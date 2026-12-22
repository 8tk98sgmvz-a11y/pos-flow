export function claveSku(sku: unknown) {
  return String(sku || '').trim().toLowerCase();
}

export function claveNombre(nombre: unknown) {
  return String(nombre || '').trim().toLowerCase();
}

/** Misma ficha si comparte SKU; si no hay SKU, si comparte nombre. */
export function claveProducto(p: { nombre?: unknown; sku?: unknown }) {
  const sku = claveSku(p.sku);
  if (sku) return `sku:${sku}`;
  return `nombre:${claveNombre(p.nombre)}`;
}

export function mismoProducto(
  a: { nombre?: unknown; sku?: unknown },
  b: { nombre?: unknown; sku?: unknown }
) {
  const skuA = claveSku(a.sku);
  const skuB = claveSku(b.sku);
  if (skuA && skuB) return skuA === skuB;
  return claveNombre(a.nombre) !== '' && claveNombre(a.nombre) === claveNombre(b.nombre);
}

type FilaProducto = {
  id: string;
  nombre?: unknown;
  sku?: unknown;
  stock?: unknown;
  stockTienda?: unknown;
  stockAlmacen?: unknown;
  createdAt?: unknown;
};

function stockTiendaDe(p: FilaProducto) {
  return Number(p.stockTienda ?? p.stock ?? 0);
}

function masViejo(a: FilaProducto, b: FilaProducto) {
  const ta = String(a.createdAt || '');
  const tb = String(b.createdAt || '');
  if (ta && tb && ta !== tb) return ta < tb ? a : b;
  return String(a.id) < String(b.id) ? a : b;
}

/** Deja una sola fila por SKU o nombre y conserva el stock más bajo de cada depósito. */
export function unificarProductos<T extends FilaProducto>(rows: readonly T[]): T[] {
  const grupos = new Map<string, T>();
  for (const row of rows) {
    const clave = claveProducto(row);
    const prev = grupos.get(clave);
    if (!prev) {
      grupos.set(clave, { ...row });
      continue;
    }
    const base = masViejo(prev, row);
    const stockTienda = Math.min(stockTiendaDe(prev), stockTiendaDe(row));
    const stockAlmacen = Math.min(Number(prev.stockAlmacen || 0), Number(row.stockAlmacen || 0));
    grupos.set(clave, {
      ...prev,
      ...row,
      ...base,
      stock: stockTienda,
      stockTienda,
      stockAlmacen,
    });
  }
  return [...grupos.values()];
}
