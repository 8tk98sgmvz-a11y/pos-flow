import type { ProductoPos } from './tipos';
import { esProductoDemo } from '@/lib/productos-demo';
import { encabezadoSupervisor } from '@/lib/supervisor';
import { unificarProductos } from '@/lib/clave-producto';
import { guardarLocal, leerLocal } from '@/lib/cache-local';
import { fetchRed } from '@/lib/red';

const CACHE_PRODUCTOS = 'productos';

export function leerProductosCache(): ProductoPos[] {
  const rows = leerLocal<ProductoPos[]>(CACHE_PRODUCTOS);
  return Array.isArray(rows) ? rows : [];
}

export function guardarProductosCache(rows: ProductoPos[]) {
  guardarLocal(CACHE_PRODUCTOS, rows);
}

export async function listarProductos(): Promise<ProductoPos[]> {
  const respaldo = leerProductosCache();
  try {
    const res = await fetchRed('/api/productos', { timeoutMs: 18000, reintentos: 1 });
    if (!res.ok) return respaldo;
    const data = await res.json();
    const rows = Array.isArray(data) ? data : [];
    const limpios = unificarProductos(rows.filter((p: ProductoPos) => !esProductoDemo(p.nombre)));
    guardarLocal(CACHE_PRODUCTOS, limpios);
    return limpios;
  } catch {
    return respaldo;
  }
}

export async function guardarProducto(
  p: ProductoPos,
  extra?: { ajuste?: boolean; ubicacion?: string }
) {
  const { fetchRed } = await import('@/lib/red');
  const res = await fetchRed('/api/productos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...encabezadoSupervisor() },
    timeoutMs: 18000,
    reintentos: 1,
    body: JSON.stringify({
      ...p,
      ajuste: extra?.ajuste || undefined,
      ubicacion: extra?.ubicacion || undefined,
      stock: Number(p.stockTienda ?? p.stock ?? 0),
      stockAlmacen: Number(p.stockAlmacen || 0),
      stockMinimo: Number(p.stockMinimo || 0),
    }),
  });
  if (res.status === 403) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Pide la clave de supervisor');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo guardar');
  }
  const data = await res.json().catch(() => ({}));
  return String(data.id || p.id);
}

export async function cargarProductos(): Promise<ProductoPos[]> {
  try {
    const fromDb = await listarProductos();
    return fromDb.map((p) => {
      const stockTienda = Number(p.stock || 0);
      const stockAlmacen = Number(p.stockAlmacen || 0);
      return {
        ...p,
        precio: Number(p.precio || 0),
        costo: Number(p.costo || 0),
        stock: stockTienda,
        stockTienda,
        stockAlmacen,
        stockMinimo: Number(p.stockMinimo || 0),
        barcode: String(p.barcode || ''),
      };
    });
  } catch {
    return [];
  }
}
