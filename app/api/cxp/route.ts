import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, transaction } from '@/lib/db';
import { asentarCxp, asentarPagoCxp, revertirAsiento } from '@/lib/services/server/ledger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const estado = new URL(request.url).searchParams.get('estado');
    const rows = estado
      ? await all(
          `SELECT * FROM cuentas_por_pagar WHERE "cuentaId" = ? AND estado = ? ORDER BY "createdAt" DESC`,
          [cuentaId, estado.toUpperCase()]
        )
      : await all(`SELECT * FROM cuentas_por_pagar WHERE "cuentaId" = ? ORDER BY "createdAt" DESC`, [cuentaId]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/cxp') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = body.id || `cxp-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    const proveedor = String(body.proveedor || '').trim() || 'Proveedor';
    const descripcion = String(body.descripcion || '');
    const monto = Number(body.monto || 0);
    const estado = String(body.estado || 'ABIERTA').toUpperCase();
    const fechaVencimiento = body.fechaVencimiento || null;
    const categoria = body.categoria || null;

    if (monto <= 0) {
      return NextResponse.json({ ok: false, error: 'Monto inválido' }, { status: 400 });
    }

    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    await transaction(async (tx) => {
      await tx.run(
        `INSERT INTO cuentas_por_pagar
         (id, "createdAt", proveedor, descripcion, monto, estado, "fechaVencimiento", categoria, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           "createdAt" = EXCLUDED."createdAt",
           proveedor = EXCLUDED.proveedor,
           descripcion = EXCLUDED.descripcion,
           monto = EXCLUDED.monto,
           estado = EXCLUDED.estado,
           "fechaVencimiento" = EXCLUDED."fechaVencimiento",
           categoria = EXCLUDED.categoria
         WHERE cuentas_por_pagar."cuentaId" = EXCLUDED."cuentaId"`,
        [id, createdAt, proveedor, descripcion, monto, estado, fechaVencimiento, categoria, cuentaId]
      );
      await asentarCxp(tx, { cuentaId, usuario, id: String(id), monto, createdAt });
    });

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: mensajeErrorApi(e, '/api/cxp') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });

    const estado = String(body.estado || 'PAGADA').toUpperCase();
    await transaction(async (tx) => {
      const actual = await tx.get<{ monto?: number; estado?: string }>(
        `SELECT monto, estado FROM cuentas_por_pagar WHERE id = ? AND "cuentaId" = ?`,
        [id, cuentaId]
      );
      await tx.run(`UPDATE cuentas_por_pagar SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [estado, id, cuentaId]);
      if (estado === 'PAGADA' && String(actual?.estado || '').toUpperCase() !== 'PAGADA') {
        await asentarPagoCxp(tx, { cuentaId, usuario, id, monto: Number(actual?.monto || 0) });
      }
      if (estado !== 'PAGADA' && String(actual?.estado || '').toUpperCase() === 'PAGADA') {
        await revertirAsiento(tx, cuentaId, `cxp:${id}:pago`, usuario, `Pago reabierto ${id}`);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: mensajeErrorApi(e, '/api/cxp') }, { status: 500 });
  }
}
