import type { UbicacionActiva } from '@/lib/inventario/ubicacion';
import { money } from '@/lib/money';
import type { ItemCarrito, ProductoPos } from './tipos';

export function verEnUbicacion(p: ProductoPos, u: UbicacionActiva): ProductoPos {
  const stockTienda = Number(p.stockTienda ?? p.stock ?? 0);
  const stockAlmacen = Number(p.stockAlmacen ?? 0);
  return {
    ...p,
    stockTienda,
    stockAlmacen,
    stock: u === 'Almacén' ? stockAlmacen : stockTienda,
  };
}

/** Descuenta la ubicación activa y deja el otro depósito intacto. */
export function descontarEn(productos: ProductoPos[], items: ItemCarrito[], u: UbicacionActiva) {
  return productos.map((p) => {
    const hit = items.find((i) => i.id === p.id);
    if (!hit || String(p.id || '').startsWith('rapida-')) return verEnUbicacion(p, u);
    const qty = Number(hit.quantity || 0);
    if (u === 'Almacén') {
      return verEnUbicacion(
        { ...p, stockAlmacen: Math.max(0, Number(p.stockAlmacen || 0) - qty) },
        u
      );
    }
    return verEnUbicacion(
      { ...p, stockTienda: Math.max(0, Number(p.stockTienda ?? p.stock ?? 0) - qty) },
      u
    );
  });
}

export function totalCarrito(carrito: ItemCarrito[]) {
  return money(carrito.reduce((acc, item) => acc + Number(item.precio || 0) * Number(item.quantity || 0), 0));
}

export function costoCarrito(carrito: ItemCarrito[]) {
  return money(carrito.reduce((acc, item) => acc + Number(item.costo || 0) * Number(item.quantity || 0), 0));
}

export function agregarUnidad(prev: ItemCarrito[], prod: ProductoPos): { carrito: ItemCarrito[]; aviso?: string } {
  if (Number(prod.stock || 0) <= 0) return { carrito: prev, aviso: 'Sin stock' };
  const found = prev.find((i) => i.id === prod.id);
  if (found) {
    if (found.quantity >= Number(prod.stock || 0)) return { carrito: prev, aviso: 'No hay más stock' };
    return { carrito: prev.map((i) => (i.id === prod.id ? { ...i, quantity: i.quantity + 1 } : i)) };
  }
  return { carrito: [...prev, { ...prod, quantity: 1 }] };
}

export function bajarStock(productos: ProductoPos[], items: ItemCarrito[]) {
  return productos.map((p) => {
    const inCart = items.find((c) => c.id === p.id);
    if (!inCart) return p;
    return { ...p, stock: Math.max(0, Number(p.stock || 0) - inCart.quantity) };
  });
}

export function subirStock(productos: ProductoPos[], items: ItemCarrito[]) {
  return productos.map((p) => {
    const inCart = items.find((c) => c.id === p.id);
    if (!inCart || String(inCart.id || '').startsWith('rapida-')) return p;
    return { ...p, stock: Number(p.stock || 0) + Number(inCart.quantity || 0) };
  });
}

export function cambiarCantidad(
  prev: ItemCarrito[],
  id: string,
  delta: number,
  stockMax?: number
): { carrito: ItemCarrito[]; aviso?: string } {
  const found = prev.find((i) => i.id === id);
  if (!found) return { carrito: prev };
  const nextQty = found.quantity + delta;
  if (nextQty <= 0) return { carrito: prev.filter((i) => i.id !== id) };
  if (stockMax != null && nextQty > stockMax) return { carrito: prev, aviso: 'No hay más stock' };
  return { carrito: prev.map((i) => (i.id === id ? { ...i, quantity: nextQty } : i)) };
}

export function itemVentaRapida(monto: number, nota: string): ItemCarrito {
  const m = Math.round((Number(monto) || 0) * 100) / 100;
  return {
    id: `rapida-${Date.now()}`,
    nombre: nota.trim() || 'Venta rápida',
    precio: m,
    costo: 0,
    stock: 9999,
    sku: '',
    imagen: '',
    quantity: 1,
  };
}
