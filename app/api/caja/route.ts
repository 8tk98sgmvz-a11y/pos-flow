import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, run } from '@/lib/db';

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
    const body = await request.json();
    const tipo = String(body.tipo || '').toLowerCase();
    const id = body.id || `${tipo}-${Date.now()}`;
    const descripcion = String(body.descripcion || '').trim() || (tipo === 'gasto' ? 'Gasto' : 'Ingreso');
    const monto = Number(body.monto || 0);
    const canal = String(body.canal || 'EFECTIVO').toUpperCase();
    const createdAt = body.createdAt || new Date().toISOString();

    if (monto <= 0) {
      return NextResponse.json({ ok: false, error: 'Monto inválido' }, { status: 400 });
    }

    const upsert = `INSERT INTO %TABLE% (id, descripcion, monto, canal, "createdAt", "cuentaId")
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET
        descripcion = EXCLUDED.descripcion,
        monto = EXCLUDED.monto,
        canal = EXCLUDED.canal,
        "createdAt" = EXCLUDED."createdAt"
      WHERE %TABLE%."cuentaId" = EXCLUDED."cuentaId"`;

    if (tipo === 'gasto') {
      await run(upsert.replaceAll('%TABLE%', 'gastos'), [id, descripcion, monto, canal, createdAt, cuentaId]);
    } else if (tipo === 'ingreso') {
      await run(upsert.replaceAll('%TABLE%', 'ingresos'), [id, descripcion, monto, canal, createdAt, cuentaId]);
    } else {
      return NextResponse.json({ ok: false, error: 'Tipo debe ser gasto o ingreso' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
