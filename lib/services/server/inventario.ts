import { all, run, type DbTx } from '@/lib/db';
import { normalizarUbicacion } from '@/lib/inventario/ubicacion';

export async function registrarMovimientoInventario(
  tx: DbTx,
  input: {
    cuentaId: string;
    tipo: string;
    sku?: string;
    codigo?: string;
    cantidad: number;
    origen?: string;
    destino?: string;
    refId?: string;
    nota?: string;
  }
) {
  await tx.run(
    `INSERT INTO movimientos_inventario
      (id, "createdAt", tipo, sku, codigo, cantidad, origen, destino, "refId", nota, "cuentaId")
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `mi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      new Date().toISOString(),
      String(input.tipo || '').trim(),
      String(input.sku || '').trim(),
      String(input.codigo || '').trim(),
      Number(input.cantidad || 0),
      String(input.origen || '').trim(),
      String(input.destino || '').trim(),
      String(input.refId || '').trim(),
      String(input.nota || '').trim(),
      input.cuentaId,
    ]
  );
}

/** Marca unidades EN_TIENDA como VENDIDA por SKU (hasta qty) dentro de la tx. */
export async function marcarUnidadesVendidasTx(
  tx: DbTx,
  cuentaId: string,
  sku: string,
  qty: number,
  ventaId: string,
  ubicacion = 'Tienda'
) {
  if (!sku || qty <= 0) return;
  const rows = await tx.all<{ id: string; codigo: string }>(
    `SELECT id, codigo FROM unidades
     WHERE "cuentaId" = ? AND lower(sku) = lower(?) AND estado = 'EN_TIENDA' AND ubicacion = ?
     ORDER BY "createdAt" ASC
     LIMIT ?`,
    [cuentaId, sku, ubicacion, qty]
  );
  const now = new Date().toISOString();
  for (const u of rows) {
    await tx.run(
      `UPDATE unidades SET estado = 'VENDIDA', "vendidaAt" = ? WHERE id = ? AND "cuentaId" = ?`,
      [now, u.id, cuentaId]
    );
    await registrarMovimientoInventario(tx, {
      cuentaId,
      tipo: 'VENTA',
      sku,
      codigo: u.codigo,
      cantidad: 1,
      origen: normalizarUbicacion(ubicacion),
      destino: 'Vendido',
      refId: ventaId,
    });
  }
}

export async function transferirUnidadTx(
  tx: DbTx,
  input: {
    cuentaId: string;
    origen: string;
    destino: string;
    sku: string;
    codigo: string;
    cantidad: number;
    transferId: string;
    nota?: string;
  }
) {
  const sku = String(input.sku || '').trim();
  const codigo = String(input.codigo || '').trim();
  const qty = Math.max(1, Number(input.cantidad || 1));

  if (codigo) {
    const unidad = await tx.get<{ id: string; estado: string; ubicacion?: string }>(
      `SELECT id, estado, ubicacion FROM unidades
       WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
      [input.cuentaId, codigo]
    );
    if (!unidad) throw new Error('Serie/IMEI no encontrada');
    if (String(unidad.estado).toUpperCase() !== 'EN_TIENDA') {
      throw new Error('La unidad no está disponible en tienda/almacén');
    }
    await tx.run(`UPDATE unidades SET ubicacion = ? WHERE id = ? AND "cuentaId" = ?`, [
      input.destino,
      unidad.id,
      input.cuentaId,
    ]);
    await registrarMovimientoInventario(tx, {
      cuentaId: input.cuentaId,
      tipo: 'TRANSFERENCIA',
      sku: sku || '',
      codigo,
      cantidad: 1,
    origen: normalizarUbicacion(input.origen),
    destino: normalizarUbicacion(input.destino),
    refId: input.transferId,
    nota: input.nota,
  });
  return;
}

  if (!sku) throw new Error('Indica SKU o código de serie');

  const prod = await tx.get<{ id: string; stock: number; stockAlmacen: number }>(
    `SELECT id, stock, "stockAlmacen" FROM productos WHERE "cuentaId" = ? AND lower(sku) = lower(?) LIMIT 1`,
    [input.cuentaId, sku]
  );
  if (!prod) throw new Error('Producto no encontrado');
  const desdeTienda = input.origen.toLowerCase().includes('tienda');
  const haciaAlmacen = input.destino.toLowerCase().includes('almac');
  const desdeAlmacen = input.origen.toLowerCase().includes('almac');
  const haciaTienda = input.destino.toLowerCase().includes('tienda');
  if (desdeTienda && Number(prod.stock || 0) < qty) throw new Error('Stock insuficiente en Tienda');
  if (desdeAlmacen && Number(prod.stockAlmacen || 0) < qty) throw new Error('Stock insuficiente en Almacén');

  if (desdeTienda && haciaAlmacen) {
    await tx.run(
      `UPDATE productos SET stock = GREATEST(0, stock - ?), "stockAlmacen" = "stockAlmacen" + ? WHERE id = ? AND "cuentaId" = ?`,
      [qty, qty, prod.id, input.cuentaId]
    );
  } else if (desdeAlmacen && haciaTienda) {
    await tx.run(
      `UPDATE productos SET stock = stock + ?, "stockAlmacen" = GREATEST(0, "stockAlmacen" - ?) WHERE id = ? AND "cuentaId" = ?`,
      [qty, qty, prod.id, input.cuentaId]
    );
  }

  await registrarMovimientoInventario(tx, {
    cuentaId: input.cuentaId,
    tipo: 'TRANSFERENCIA',
    sku,
    cantidad: qty,
    origen: normalizarUbicacion(input.origen),
    destino: normalizarUbicacion(input.destino),
    refId: input.transferId,
    nota: input.nota,
  });
}

/** Ventas que descontaron stock y no dejaron Kardex. Se completa una sola vez por ticket y SKU. */
export async function completarKardexVentas(cuentaId: string) {
  const faltan = await all<{
    ventaId: string;
    createdAt: string;
    ubicacion: string;
    sku: string;
    nombre: string;
    quantity: number;
    estado: string;
  }>(
    `SELECT v.id AS "ventaId", v."createdAt", v.ubicacion, i.sku, i.nombre, i.quantity, v.estado
     FROM ventas v
     JOIN venta_items i ON i."ventaId" = v.id AND i."cuentaId" = v."cuentaId"
     WHERE v."cuentaId" = ?
       AND upper(COALESCE(v.estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO', 'CAMBIO')
       AND COALESCE(i."productoId", '') <> ''
       AND i."productoId" NOT LIKE 'rapida-%'
       AND NOT EXISTS (
         SELECT 1 FROM movimientos_inventario m
         WHERE m."cuentaId" = v."cuentaId" AND m."refId" = v.id AND m.tipo = 'VENTA'
           AND lower(m.sku) = lower(COALESCE(i.sku, ''))
       )`,
    [cuentaId]
  );
  for (let i = 0; i < faltan.length; i++) {
    const fila = faltan[i];
    const lugar = normalizarUbicacion(fila.ubicacion);
    await run(
      `INSERT INTO movimientos_inventario
        (id, "createdAt", tipo, sku, codigo, cantidad, origen, destino, "refId", nota, "cuentaId")
       VALUES (?, ?, 'VENTA', ?, '', ?, ?, 'Vendido', ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [
        `mi-bf-${fila.ventaId}-${i}`,
        fila.createdAt,
        String(fila.sku || ''),
        Number(fila.quantity || 0),
        lugar,
        fila.ventaId,
        String(fila.nombre || ''),
        cuentaId,
      ]
    );
  }
}
