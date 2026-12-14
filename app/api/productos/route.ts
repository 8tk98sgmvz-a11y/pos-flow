import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all(
      'SELECT id, nombre, precio, costo, stock, "stockAlmacen", sku, barcode, "createdAt" FROM productos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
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
    const id = body.id || `p-${Date.now()}`;
    const nombre = String(body.nombre || '').trim();
    const precio = Number(body.precio || 0);
    const costo = Number(body.costo || 0);
    const stock = Number(body.stock || 0);
    const stockAlmacen = Number(body.stockAlmacen || 0);
    const sku = String(body.sku || '').trim();
    const imagen = String(body.imagen || '');
    const createdAt = body.createdAt || new Date().toISOString();

    if (!nombre) {
      return NextResponse.json({ ok: false, error: 'Nombre obligatorio' }, { status: 400 });
    }

    const existing = await get<{ id: string; barcode?: string }>(
      'SELECT id, barcode FROM productos WHERE id = ? AND "cuentaId" = ?',
      [id, cuentaId]
    );
    const barcode = body.barcode == null ? String(existing?.barcode || '') : String(body.barcode).trim();
    if (existing) {
      await run(
        `UPDATE productos SET nombre = ?, precio = ?, costo = ?, stock = ?, "stockAlmacen" = ?, sku = ?, barcode = ?, imagen = ? WHERE id = ? AND "cuentaId" = ?`,
        [nombre, precio, costo, stock, stockAlmacen, sku, barcode, imagen, id, cuentaId]
      );
    } else {
      await run(
        `INSERT INTO productos (id, nombre, precio, costo, stock, "stockAlmacen", sku, barcode, imagen, "createdAt", "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, nombre, precio, costo, stock, stockAlmacen, sku, barcode, imagen, createdAt, cuentaId]
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
