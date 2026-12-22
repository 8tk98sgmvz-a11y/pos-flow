import { run, transaction, type DbTx } from '@/lib/db';
import { claveNombre, claveSku, mismoProducto } from '@/lib/clave-producto';

export type ProductoFila = {
  id: string;
  nombre: string;
  precio: number;
  costo: number;
  stock: number;
  stockAlmacen: number;
  stockMinimo: number;
  sku: string;
  barcode: string;
  imagen?: string;
  createdAt: string;
};

const SELECT_PRODUCTO =
  'SELECT id, nombre, precio, costo, stock, "stockAlmacen", "stockMinimo", sku, barcode, imagen, "createdAt" FROM productos';

export async function buscarProductoExistente(
  tx: DbTx,
  cuentaId: string,
  input: { id?: string; nombre: string; sku: string }
) {
  if (input.id) {
    const porId = await tx.get<ProductoFila>(`${SELECT_PRODUCTO} WHERE id = ? AND "cuentaId" = ?`, [
      input.id,
      cuentaId,
    ]);
    if (porId) return porId;
  }
  const sku = claveSku(input.sku);
  if (sku) {
    const porSku = await tx.get<ProductoFila>(
      `${SELECT_PRODUCTO} WHERE "cuentaId" = ? AND lower(sku) = ? ORDER BY "createdAt" ASC LIMIT 1`,
      [cuentaId, sku]
    );
    if (porSku) return porSku;
  }
  const nombre = claveNombre(input.nombre);
  if (!nombre) return undefined;
  const candidatos = await tx.all<ProductoFila>(
    `${SELECT_PRODUCTO} WHERE "cuentaId" = ? AND lower(nombre) = ? ORDER BY "createdAt" ASC`,
    [cuentaId, nombre]
  );
  return candidatos.find((row) => mismoProducto(row, input));
}

export async function fusionarProductosDuplicados(cuentaId: string) {
  await transaction(async (tx) => {
    const rows = await tx.all<ProductoFila>(
      `${SELECT_PRODUCTO} WHERE "cuentaId" = ? ORDER BY "createdAt" ASC, id ASC`,
      [cuentaId]
    );
    const usados = new Set<string>();
    for (const row of rows) {
      if (usados.has(row.id)) continue;
      const grupo = rows.filter((otro) => !usados.has(otro.id) && mismoProducto(row, otro));
      for (const item of grupo) usados.add(item.id);
      if (grupo.length < 2) continue;
      const canon = grupo[0];
      const extras = grupo.slice(1);
      const stock = Math.min(...grupo.map((p) => Number(p.stock || 0)));
      const stockAlmacen = Math.min(...grupo.map((p) => Number(p.stockAlmacen || 0)));
      const reciente = grupo[grupo.length - 1];
      await tx.run(
        `UPDATE productos SET nombre = ?, precio = ?, costo = ?, stock = ?, "stockAlmacen" = ?, "stockMinimo" = ?, sku = ?, barcode = ?, imagen = ?
         WHERE id = ? AND "cuentaId" = ?`,
        [
          reciente.nombre || canon.nombre,
          Number(reciente.precio || canon.precio || 0),
          Number(reciente.costo || canon.costo || 0),
          stock,
          stockAlmacen,
          Math.max(...grupo.map((p) => Number(p.stockMinimo || 0))),
          reciente.sku || canon.sku,
          reciente.barcode || canon.barcode,
          reciente.imagen || canon.imagen || '',
          canon.id,
          cuentaId,
        ]
      );
      for (const extra of extras) {
        await tx.run(
          `UPDATE venta_items SET "productoId" = ? WHERE "productoId" = ? AND "cuentaId" = ?`,
          [canon.id, extra.id, cuentaId]
        );
        await tx.run(
          `UPDATE devolucion_items SET "productoId" = ? WHERE "productoId" = ? AND "cuentaId" = ?`,
          [canon.id, extra.id, cuentaId]
        );
        await tx.run(
          `UPDATE movimientos_inventario SET "refId" = ? WHERE "refId" = ? AND "cuentaId" = ?`,
          [canon.id, extra.id, cuentaId]
        );
        await tx.run(`DELETE FROM productos WHERE id = ? AND "cuentaId" = ?`, [extra.id, cuentaId]);
      }
    }
  });
  try {
    await run(
      `CREATE UNIQUE INDEX IF NOT EXISTS productos_cuenta_sku ON productos ("cuentaId", lower(sku)) WHERE sku IS NOT NULL AND sku <> ''`
    );
  } catch {
    /* El índice se crea cuando ya no quedan SKU repetidos. */
  }
}
