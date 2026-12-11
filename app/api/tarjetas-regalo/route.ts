import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const { searchParams } = new URL(request.url);
    const codigo = String(searchParams.get('codigo') || '').trim();
    if (codigo) {
      const row = await get(
        `SELECT * FROM tarjetas_regalo WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
        [cuentaId, codigo]
      );
      return NextResponse.json(row ? [row] : []);
    }
    const rows = await all(
      'SELECT * FROM tarjetas_regalo WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
      [cuentaId]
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
    const codigo = String(body.codigo || '').trim().toUpperCase();
    const saldo = Math.max(0, Number(body.saldo || 0));
    if (!codigo) {
      return NextResponse.json({ ok: false, error: 'Código obligatorio' }, { status: 400 });
    }
    if (saldo <= 0) {
      return NextResponse.json({ ok: false, error: 'Saldo debe ser mayor a 0' }, { status: 400 });
    }
    const dup = await get(
      `SELECT id FROM tarjetas_regalo WHERE "cuentaId" = ? AND lower(codigo) = lower(?)`,
      [cuentaId, codigo]
    );
    if (dup) {
      return NextResponse.json({ ok: false, error: 'Ese código ya existe' }, { status: 409 });
    }
    const id = body.id || `tg-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    await run(
      `INSERT INTO tarjetas_regalo
        (id, "createdAt", codigo, saldo, estado, nota, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, createdAt, codigo, saldo, String(body.estado || 'ACTIVA'), String(body.nota || '').trim(), cuentaId]
    );
    return NextResponse.json(
      await get('SELECT * FROM tarjetas_regalo WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });
    if (body.estado) {
      await run(`UPDATE tarjetas_regalo SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [
        String(body.estado),
        id,
        cuentaId,
      ]);
    }
    if (body.saldo != null) {
      await run(`UPDATE tarjetas_regalo SET saldo = ? WHERE id = ? AND "cuentaId" = ?`, [
        Math.max(0, Number(body.saldo)),
        id,
        cuentaId,
      ]);
    }
    return NextResponse.json(
      await get('SELECT * FROM tarjetas_regalo WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
