import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const estado = new URL(request.url).searchParams.get('estado');
    const rows = estado
      ? await all(
          `SELECT * FROM cuentas_por_cobrar WHERE "cuentaId" = ? AND estado = ? ORDER BY "createdAt" DESC`,
          [cuentaId, estado.toUpperCase()]
        )
      : await all(`SELECT * FROM cuentas_por_cobrar WHERE "cuentaId" = ? ORDER BY "createdAt" DESC`, [cuentaId]);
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
    const id = body.id || `cxc-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    const cliente = String(body.cliente || '').trim();
    const descripcion = String(body.descripcion || '');
    const monto = Number(body.monto || 0);
    const estado = String(body.estado || 'ABIERTA').toUpperCase();
    const ventaId = body.ventaId || null;
    const telefono = body.telefono || null;

    if (body.id && telefono !== null && monto <= 0 && !cliente && !descripcion) {
      await run(`UPDATE cuentas_por_cobrar SET telefono = ? WHERE id = ? AND "cuentaId" = ?`, [
        String(telefono),
        body.id,
        cuentaId,
      ]);
      return NextResponse.json({ ok: true, id: body.id });
    }

    if (monto <= 0) {
      return NextResponse.json({ ok: false, error: 'Monto inválido' }, { status: 400 });
    }

    await run(
      `INSERT INTO cuentas_por_cobrar
       (id, "createdAt", cliente, descripcion, monto, estado, "ventaId", telefono, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         "createdAt" = EXCLUDED."createdAt",
         cliente = EXCLUDED.cliente,
         descripcion = EXCLUDED.descripcion,
         monto = EXCLUDED.monto,
         estado = EXCLUDED.estado,
         "ventaId" = EXCLUDED."ventaId",
         telefono = EXCLUDED.telefono
       WHERE cuentas_por_cobrar."cuentaId" = EXCLUDED."cuentaId"`,
      [id, createdAt, cliente || 'Cliente', descripcion, monto, estado, ventaId, telefono, cuentaId]
    );

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });

    if (body.telefono !== undefined) {
      await run(`UPDATE cuentas_por_cobrar SET telefono = ? WHERE id = ? AND "cuentaId" = ?`, [
        String(body.telefono || '').replace(/\D/g, ''),
        id,
        cuentaId,
      ]);
    }
    if (body.estado) {
      const estado = String(body.estado).toUpperCase();
      await run(`UPDATE cuentas_por_cobrar SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [estado, id, cuentaId]);
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
