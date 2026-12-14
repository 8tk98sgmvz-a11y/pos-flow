import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';
import { exigirSupervisor } from '@/lib/services/server/supervisor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all(
      'SELECT id, nombre, precio, costo, stock, "stockAlmacen", "stockMinimo", sku, barcode, "createdAt" FROM productos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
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

    const existing = await get<{
      id: string;
      barcode?: string;
      precio?: number;
      stock?: number;
      stockAlmacen?: number;
      stockMinimo?: number;
      sku?: string;
    }>('SELECT id, barcode, precio, stock, "stockAlmacen", "stockMinimo", sku FROM productos WHERE id = ? AND "cuentaId" = ?', [
      id,
      cuentaId,
    ]);
    const barcode = body.barcode == null ? String(existing?.barcode || '') : String(body.barcode).trim();
    const stockMinimo = body.stockMinimo == null ? Number(existing?.stockMinimo || 0) : Number(body.stockMinimo || 0);
    const precioCambio = existing && Math.abs(Number(existing.precio || 0) - precio) > 0.001;
    const stockCambio =
      existing &&
      (Math.abs(Number(existing.stock || 0) - stock) > 0.0001 ||
        Math.abs(Number(existing.stockAlmacen || 0) - stockAlmacen) > 0.0001);
    if (precioCambio || (body.ajuste && stockCambio)) {
      const deny = await exigirSupervisor(request, cuentaId);
      if (deny) return deny;
    }
    if (existing) {
      await run(
        `UPDATE productos SET nombre = ?, precio = ?, costo = ?, stock = ?, "stockAlmacen" = ?, "stockMinimo" = ?, sku = ?, barcode = ?, imagen = ? WHERE id = ? AND "cuentaId" = ?`,
        [nombre, precio, costo, stock, stockAlmacen, stockMinimo, sku, barcode, imagen, id, cuentaId]
      );
    } else {
      await run(
        `INSERT INTO productos (id, nombre, precio, costo, stock, "stockAlmacen", "stockMinimo", sku, barcode, imagen, "createdAt", "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, nombre, precio, costo, stock, stockAlmacen, stockMinimo, sku, barcode, imagen, createdAt, cuentaId]
      );
    }
    await anotarMovimiento(cuentaId, existing, { id, sku, stock, stockAlmacen, movimiento: String(body.movimiento || '') });

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

async function anotarMovimiento(
  cuentaId: string,
  prev: { stock?: number; stockAlmacen?: number; sku?: string } | undefined,
  next: { id: string; sku: string; stock: number; stockAlmacen: number; movimiento: string }
) {
  const tipo = ['INGRESO', 'CONTEO', 'AJUSTE', 'MERMA'].includes(next.movimiento) ? next.movimiento : 'AJUSTE';
  const sku = next.sku || String(prev?.sku || '');
  const antesT = Number(prev?.stock || 0);
  const antesA = Number(prev?.stockAlmacen || 0);
  const pares: { lugar: string; delta: number; queda: number }[] = [];
  if (Math.abs(next.stock - antesT) > 0.0001) pares.push({ lugar: 'Tienda', delta: next.stock - antesT, queda: next.stock });
  if (Math.abs(next.stockAlmacen - antesA) > 0.0001) {
    pares.push({ lugar: 'Almacén', delta: next.stockAlmacen - antesA, queda: next.stockAlmacen });
  }
  for (const fila of pares) {
    await run(
      `INSERT INTO movimientos_inventario
       (id, "createdAt", tipo, sku, codigo, cantidad, origen, destino, "refId", nota, "cuentaId")
       VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?)`,
      [
        `mi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        new Date().toISOString(),
        tipo,
        sku,
        Math.abs(fila.delta),
        fila.delta > 0 ? 'Entrada' : 'Ajuste',
        fila.lugar,
        next.id,
        `Queda ${fila.queda}`,
        cuentaId,
      ]
    );
  }
}
