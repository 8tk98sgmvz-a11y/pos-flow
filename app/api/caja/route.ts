import { NextResponse } from 'next/server';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, transaction } from '@/lib/db';
import {
  asentarCaja,
  asentarTransferencia,
  canalDeTransfer,
  revertirAsiento,
  revertirGrupoTransferencia,
} from '@/lib/services/server/ledger';
import { mensajeErrorApi } from '@/lib/db';
import { money } from '@/lib/money';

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
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/caja') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();

    if (String(body.accion || '') === 'transferencia') {
      const fromAccountId = canalDeTransfer(String(body.fromAccountId || ''));
      const toAccountId = canalDeTransfer(String(body.toAccountId || ''));
      const amount = money(Number(body.amount || body.monto || 0));
      const feeAmount = money(Number(body.feeAmount || 0));
      const transferGroupId = String(body.transferGroupId || body.id || '').trim();
      const idempotencyKey = String(body.idempotencyKey || transferGroupId).trim();
      const scope = body.scope === 'PERSONAL' || body.scope === 'NEGOCIO' ? body.scope : 'PUENTE';
      const createdAt = String(body.createdAt || new Date().toISOString());
      if (!transferGroupId || !idempotencyKey) {
        return NextResponse.json({ ok: false, error: 'Falta la llave de la transferencia' }, { status: 400 });
      }
      if (amount <= 0) {
        return NextResponse.json({ ok: false, error: 'Monto inválido' }, { status: 400 });
      }
      if (fromAccountId === toAccountId) {
        return NextResponse.json({ ok: false, error: 'Origen y destino tienen que ser distintos' }, { status: 400 });
      }
      const salida = money(amount + Math.max(0, feeAmount));
      const descBase = String(body.descripcion || `Transferencia ${fromAccountId} a ${toAccountId}`).trim();
      const marca = `#xfer:${transferGroupId}`;
      await transaction(async (tx) => {
        await tx.run(
          `INSERT INTO gastos (id, descripcion, monto, canal, "createdAt", "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO NOTHING`,
          [`${transferGroupId}:out`, `${descBase} ${marca}`.slice(0, 240), salida, fromAccountId, createdAt, cuentaId]
        );
        await tx.run(
          `INSERT INTO ingresos (id, descripcion, monto, canal, "createdAt", "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO NOTHING`,
          [`${transferGroupId}:in`, `${descBase} ${marca}`.slice(0, 240), amount, toAccountId, createdAt, cuentaId]
        );
        await asentarTransferencia(tx, {
          cuentaId,
          usuario,
          fromAccountId,
          toAccountId,
          amount,
          feeAmount,
          scope,
          idempotencyKey,
          transferGroupId,
          createdAt,
          descripcion: descBase,
          rawTranscript: String(body.raw_transcript || ''),
        });
      });
      return NextResponse.json({ ok: true, id: transferGroupId, transferGroupId });
    }

    if (String(body.accion || '') === 'reverso-transferencia') {
      const transferGroupId = String(body.transferGroupId || body.id || '').trim();
      if (!transferGroupId) {
        return NextResponse.json({ ok: false, error: 'Reverso inválido' }, { status: 400 });
      }
      const salida = await all<{ id: string; descripcion: string; monto: number; canal: string }>(
        `SELECT id, descripcion, monto, canal FROM gastos WHERE id = ? AND "cuentaId" = ?`,
        [`${transferGroupId}:out`, cuentaId]
      );
      const entrada = await all<{ id: string; descripcion: string; monto: number; canal: string }>(
        `SELECT id, descripcion, monto, canal FROM ingresos WHERE id = ? AND "cuentaId" = ?`,
        [`${transferGroupId}:in`, cuentaId]
      );
      if (!salida[0] || !entrada[0]) {
        return NextResponse.json({ ok: true, pendiente: true });
      }
      const createdAt = new Date().toISOString();
      await transaction(async (tx) => {
        await tx.run(
          `INSERT INTO ingresos (id, descripcion, monto, canal, "createdAt", "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO NOTHING`,
          [
            `${transferGroupId}:out:reverso`,
            `Reverso · ${salida[0].descripcion}`.slice(0, 240),
            salida[0].monto,
            salida[0].canal,
            createdAt,
            cuentaId,
          ]
        );
        await tx.run(
          `INSERT INTO gastos (id, descripcion, monto, canal, "createdAt", "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO NOTHING`,
          [
            `${transferGroupId}:in:reverso`,
            `Reverso · ${entrada[0].descripcion}`.slice(0, 240),
            entrada[0].monto,
            entrada[0].canal,
            createdAt,
            cuentaId,
          ]
        );
        await revertirGrupoTransferencia(
          tx,
          cuentaId,
          transferGroupId,
          usuario,
          `Reverso · transferencia ${transferGroupId}`
        );
      });
      return NextResponse.json({ ok: true, id: `${transferGroupId}:reverso` });
    }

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
    const ambito = body.ambito === 'PERSONAL' ? 'PERSONAL' : 'NEGOCIO';
    const rawTranscript = String(body.raw_transcript || '').trim();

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
      if (!descripcion.includes('#xfer:')) {
        await asentarCaja(tx, {
          cuentaId,
          usuario,
          tipo,
          id: String(id),
          descripcion,
          monto,
          canal,
          createdAt,
          ambito,
          rawTranscript,
        });
      }
    });

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: mensajeErrorApi(e, '/api/caja') }, { status: 500 });
  }
}
