import type { ProductoPos } from './tipos';
import { esProductoDemo } from '@/lib/productos-demo';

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

export async function guardarProducto(p: ProductoPos) {
  try {
    await fetch('/api/productos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    });
  } catch {
    /* fallback local */
  }
}

export async function cargarProductos(): Promise<ProductoPos[]> {
  try {
    const fromDb = await listarProductos();
    return fromDb.map((p) => ({
      ...p,
      precio: Number(p.precio || 0),
      costo: Number(p.costo || 0),
      stock: Number(p.stock || 0),
    }));
  } catch {
    return [];
  }
}
