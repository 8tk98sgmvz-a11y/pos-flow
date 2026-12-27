import { pingLive } from '@/lib/live';
import type { UbicacionActiva } from '@/lib/inventario/ubicacion';
import { buscarPorCodigo } from '@/lib/imei';

export type ProductoConteo = {
  id: string;
  nombre: string;
  precio: number;
  costo: number;
  stock: number;
  stockAlmacen: number;
  sku: string;
  barcode: string;
  imagen: string;
};

export type Hallazgo =
  | { ok: true; producto: ProductoConteo; via: 'barcode' | 'sku' | 'serial'; serie?: string; vendida?: boolean }
  | { ok: false; codigo: string; vendida?: boolean };

function clave(v: string) {
  return String(v || '').trim().toLowerCase();
}

export function stockEn(p: ProductoConteo, ubicacion: UbicacionActiva) {
  return ubicacion === 'Almacén' ? Number(p.stockAlmacen || 0) : Number(p.stock || 0);
}

export async function cargarCatalogo(): Promise<ProductoConteo[]> {
  const res = await fetch('/api/productos', { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((p) => ({
    id: String(p.id),
    nombre: String(p.nombre || ''),
    precio: Number(p.precio || 0),
    costo: Number(p.costo || 0),
    stock: Number(p.stock || 0),
    stockAlmacen: Number(p.stockAlmacen || 0),
    sku: String(p.sku || ''),
    barcode: String(p.barcode || ''),
    imagen: String(p.imagen || ''),
  }));
}

export function buscarLocal(codigo: string, catalogo: ProductoConteo[]): Hallazgo | null {
  const c = clave(codigo);
  if (!c) return { ok: false, codigo: codigo.trim() };
  const porBarcode = catalogo.find((p) => clave(p.barcode) === c);
  if (porBarcode) return { ok: true, producto: porBarcode, via: 'barcode' };
  const porSku = catalogo.find((p) => clave(p.sku) === c);
  if (porSku) return { ok: true, producto: porSku, via: 'sku' };
  return null;
}

export async function buscarEnCatalogo(codigo: string, catalogo: ProductoConteo[]): Promise<Hallazgo> {
  const local = buscarLocal(codigo, catalogo);
  if (local) return local;

  const unidad = await buscarPorCodigo(codigo);
  if (unidad) {
    const producto = catalogo.find((p) => clave(p.sku) === clave(unidad.sku));
    if (producto) {
      return {
        ok: true,
        producto,
        via: 'serial',
        serie: unidad.codigo,
        vendida: unidad.estado === 'VENDIDA',
      };
    }
  }
  if (unidad?.estado === 'VENDIDA') return { ok: false, codigo: codigo.trim(), vendida: true };
  return { ok: false, codigo: codigo.trim() };
}

export async function persistirProducto(p: ProductoConteo, movimiento?: string) {
  await guardar(movimiento ? { ...p, movimiento } : p);
  return p;
}

async function guardar(p: ProductoConteo & { movimiento?: string; ubicacion?: string }) {
  const res = await fetch('/api/productos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error('No se pudo guardar el stock');
  pingLive();
}

export async function sumarStock(p: ProductoConteo, ubicacion: UbicacionActiva): Promise<ProductoConteo> {
  const next =
    ubicacion === 'Almacén'
      ? { ...p, stockAlmacen: Number(p.stockAlmacen || 0) + 1 }
      : { ...p, stock: Number(p.stock || 0) + 1 };
  await guardar(next);
  return next;
}

export async function ajustarStock(
  p: ProductoConteo,
  ubicacion: UbicacionActiva,
  delta: number
): Promise<ProductoConteo> {
  const actual = stockEn(p, ubicacion);
  const qty = Math.max(0, actual + delta);
  const next =
    ubicacion === 'Almacén' ? { ...p, stockAlmacen: qty } : { ...p, stock: qty };
  await guardar(next);
  return next;
}

export async function crearConCodigo(
  codigo: string,
  nombre: string,
  precio: number,
  ubicacion: UbicacionActiva,
  stockInicial = 1,
  costo = 0
): Promise<ProductoConteo> {
  const qty = Math.max(0, Number(stockInicial) || 0);
  const producto: ProductoConteo = {
    id: `p-${Date.now()}`,
    nombre: nombre.trim(),
    precio,
    costo: Math.max(0, Number(costo) || 0),
    stock: ubicacion === 'Tienda' ? qty : 0,
    stockAlmacen: ubicacion === 'Almacén' ? qty : 0,
    sku: codigo.trim(),
    barcode: codigo.trim(),
    imagen: '',
  };
  await guardar({ ...producto, ubicacion });
  return producto;
}

export async function vincularCodigo(p: ProductoConteo, codigo: string) {
  const next = { ...p, barcode: codigo.trim(), sku: p.sku.trim() || codigo.trim() };
  return persistirProducto(next);
}

export async function asociarCodigo(p: ProductoConteo, codigo: string, ubicacion: UbicacionActiva) {
  const conCodigo = { ...p, barcode: codigo.trim(), sku: p.sku.trim() || codigo.trim() };
  return sumarStock(conCodigo, ubicacion);
}
