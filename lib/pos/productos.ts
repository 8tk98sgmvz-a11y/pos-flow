import type { ProductoPos } from './tipos';
import { esProductoDemo } from '@/lib/productos-demo';
import { encabezadoSupervisor } from '@/lib/supervisor';

export async function listarProductos(): Promise<ProductoPos[]> {
  try {
    const res = await fetch('/api/productos');
    if (!res.ok) return [];
    const data = await res.json();
    const rows = Array.isArray(data) ? data : [];
    return rows.filter((p: ProductoPos) => !esProductoDemo(p.nombre));
  } catch {
    return [];
  }
}

export async function guardarProducto(p: ProductoPos, extra?: { ajuste?: boolean }) {
  const res = await fetch('/api/productos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...encabezadoSupervisor() },
    body: JSON.stringify({
      ...p,
      ajuste: extra?.ajuste || undefined,
      stock: Number(p.stockTienda ?? p.stock ?? 0),
      stockAlmacen: Number(p.stockAlmacen || 0),
      stockMinimo: Number(p.stockMinimo || 0),
    }),
  });
  if (res.status === 403) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Pide la clave de supervisor');
  }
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
