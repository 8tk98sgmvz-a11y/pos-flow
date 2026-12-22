import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const codigo = String(searchParams.get('codigo') || '').trim();
    const sku = String(searchParams.get('sku') || '').trim();
    if (codigo) {
      const row = await get(
        `SELECT * FROM unidades WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
        [cuentaId, codigo]
      );
      return NextResponse.json(row ? [row] : []);
    }
    if (sku) {
      const rows = await all(
        `SELECT * FROM unidades WHERE "cuentaId" = ? AND lower(sku) = lower(?) ORDER BY "createdAt" DESC`,
        [cuentaId, sku]
      );
      return NextResponse.json(rows);
    }
    const rows = await all('SELECT * FROM unidades WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/unidades') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const codigo = String(body.codigo || '').trim();
    const sku = String(body.sku || '').trim();
    if (!codigo || !sku) {
      return NextResponse.json({ ok: false, error: 'SKU y código obligatorios' }, { status: 400 });
    }
    const dup = await get<{ sku?: string; estado?: string }>(
      'SELECT * FROM unidades WHERE "cuentaId" = ? AND lower(codigo) = lower(?)',
      [cuentaId, codigo]
    );
    if (dup) {
      const msg =
        dup.estado === 'VENDIDA'
          ? `Ese código ya se vendió (${dup.sku}).`
          : `Ese código ya está en tienda (${dup.sku}).`;
      return NextResponse.json({ ok: false, error: msg }, { status: 409 });
    }
    const id = body.id || `u-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    const ubicacion = String(body.ubicacion || '').toLowerCase().includes('almac') ? 'Almacén' : 'Tienda';
    await run(
      `INSERT INTO unidades (id, sku, codigo, estado, "createdAt", "vendidaAt", ubicacion, "cuentaId") VALUES (?, ?, ?, 'EN_TIENDA', ?, NULL, ?, ?)`,
      [id, sku, codigo, createdAt, ubicacion, cuentaId]
    );
    const row = await get('SELECT * FROM unidades WHERE id = ? AND "cuentaId" = ?', [id, cuentaId]);
    return NextResponse.json(row);
  } catch (e) {
    return NextResponse.json({ ok: false, error: mensajeErrorApi(e, '/api/unidades') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const codigo = String(body.codigo || '').trim();
    if (!codigo) return NextResponse.json({ ok: false, error: 'Falta código' }, { status: 400 });
    const vendidaAt = new Date().toISOString();
    await run(
      `UPDATE unidades SET estado = 'VENDIDA', "vendidaAt" = ? WHERE "cuentaId" = ? AND lower(codigo) = lower(?) AND estado = 'EN_TIENDA'`,
      [vendidaAt, cuentaId, codigo]
    );
    const row = await get('SELECT * FROM unidades WHERE "cuentaId" = ? AND lower(codigo) = lower(?)', [
      cuentaId,
      codigo,
    ]);
    return NextResponse.json(row || { ok: true });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/unidades') }, { status: 500 });
  }
}
