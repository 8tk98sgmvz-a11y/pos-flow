import { filterByQuery } from '@/lib/finance/normalize';
import type { ProductoPos } from './tipos';

export function filtrarProductos(productos: readonly ProductoPos[], searchTerm: string) {
  const q = searchTerm.trim();
  if (q) {
    return filterByQuery(productos, q, (p) => [String(p.nombre || ''), String(p.sku || '')]);
  }
  return productos.filter((p) => Number(p.costo || 0) > 0 && Number(p.stock || 0) > 0);
}
