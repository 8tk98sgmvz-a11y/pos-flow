import { NextResponse } from 'next/server';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, transaction } from '@/lib/db';
import { asentarCaja, revertirAsiento } from '@/lib/services/server/ledger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const tipo = searchParams.get('tipo');

    if (tipo === 'gastos') {
      const rows = await all('SELECT * FROM gastos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
      return NextResponse.json(rows);
    }
    if (tipo === 'ingresos') {
      const rows = await all('SELECT * FROM ingresos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
      return NextResponse.json(rows);
    }

    type CajaRow = Record<string, unknown> & { tipo: 'gasto' | 'ingreso'; createdAt?: string };
    const gastos = (await all('SELECT * FROM gastos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId])).map(
      (r) => ({ ...r, tipo: 'gasto' as const })
    ) as CajaRow[];
    const ingresos = (await all('SELECT * FROM ingresos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId])).map(
      (r) => ({ ...r, tipo: 'ingreso' as const })
    ) as CajaRow[];
    const rows = [...gastos, ...ingresos].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();

    if (String(body.accion || '') === 'reverso') {
      const id = String(body.id || '').trim();
      const tipoOrig = String(body.tipo || '').toLowerCase();
      if (!id || (tipoOrig !== 'gasto' && tipoOrig !== 'ingreso')) {
        return NextResponse.json({ ok: false, error: 'Reverso inválido' }, { status: 400 });
      }
      const tabla = tipoOrig === 'gasto' ? 'gastos' : 'ingresos';
      const original = await all<{
        id: string;
        descripcion: string;
        monto: number;
        canal: string;
        createdAt: string;
      }>(`SELECT id, descripcion, monto, canal, "createdAt" FROM ${tabla} WHERE id = ? AND "cuentaId" = ?`, [
        id,
        cuentaId,
      ]);
      if (!original[0]) {
        return NextResponse.json({ ok: true, pendiente: true });
      }
      const contraTipo = tipoOrig === 'gasto' ? 'ingreso' : 'gasto';
      const contraTabla = contraTipo === 'gasto' ? 'gastos' : 'ingresos';
      const contraId = `${id}:reverso`;
      const createdAt = new Date().toISOString();
      await transaction(async (tx) => {
        await tx.run(
          `INSERT INTO ${contraTabla} (id, descripcion, monto, canal, "createdAt", "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO NOTHING`,
          [
            contraId,
            `Reverso · ${original[0].descripcion}`.slice(0, 240),
            original[0].monto,
            original[0].canal,
            createdAt,
            cuentaId,
          ]
        );
        await revertirAsiento(tx, cuentaId, `caja:${tipoOrig}:${id}`, usuario, `Reverso · ${original[0].descripcion}`);
      });
      return NextResponse.json({ ok: true, id: contraId });
    }

    const tipo = String(body.tipo || '').toLowerCase();
    const id = body.id || `${tipo}-${Date.now()}`;
    const descripcion = String(body.descripcion || '').trim() || (tipo === 'gasto' ? 'Gasto' : 'Ingreso');
    const monto = Number(body.monto || 0);
    const canal = String(body.canal || 'EFECTIVO').toUpperCase();
    const createdAt = body.createdAt || new Date().toISOString();

    if (monto <= 0) {
      return NextResponse.json({ ok: false, error: 'Monto inválido' }, { status: 400 });
    }
    if (tipo !== 'gasto' && tipo !== 'ingreso') {
      return NextResponse.json({ ok: false, error: 'Tipo debe ser gasto o ingreso' }, { status: 400 });
    }

    const upsert = `INSERT INTO %TABLE% (id, descripcion, monto, canal, "createdAt", "cuentaId")
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET
        descripcion = EXCLUDED.descripcion,
        monto = EXCLUDED.monto,
        canal = EXCLUDED.canal,
        "createdAt" = EXCLUDED."createdAt"
      WHERE %TABLE%."cuentaId" = EXCLUDED."cuentaId"`;

    await transaction(async (tx) => {
      await tx.run(upsert.replaceAll('%TABLE%', tipo === 'gasto' ? 'gastos' : 'ingresos'), [
        id,
        descripcion,
        monto,
        canal,
        createdAt,
        cuentaId,
      ]);
      await asentarCaja(tx, {
        cuentaId,
        usuario,
        tipo,
        id: String(id),
        descripcion,
        monto,
        canal,
        createdAt,
      });
    });

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
