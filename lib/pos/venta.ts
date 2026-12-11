import { diaNegocio } from '@/lib/money';
import { pingLive } from '@/lib/live';
import type { ItemCarrito, VentaHoy } from './tipos';

export async function postVenta(
  id: string,
  createdAt: string,
  canal: string,
  descripcion: string,
  items: ItemCarrito[],
  montoTotal: number,
  costo: number,
  cliente = ''
) {
  const res = await fetch('/api/ventas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      createdAt,
      montoTotal,
      costoTotal: costo,
      canal,
      descripcion,
      cliente,
      items: items.map((i) => ({
        productoId: i.id,
        nombre: i.nombre,
        sku: i.sku,
        quantity: i.quantity,
        precio: i.precio,
        costo: i.costo,
      })),
    }),
  });
  if (!res.ok) throw new Error('API error');
  return res.json();
}

export async function listarVentasHoy(): Promise<VentaHoy[]> {
  try {
    const res = await fetch('/api/ventas', { cache: 'no-store' });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const hoy = diaNegocio();
    return rows
      .filter((v: VentaHoy) => diaNegocio(v.createdAt) === hoy)
      .map((v: VentaHoy) => ({
        id: String(v.id || ''),
        createdAt: String(v.createdAt || ''),
        montoTotal: Number(v.montoTotal || 0),
        canal: String(v.canal || 'EFECTIVO'),
        descripcion: String(v.descripcion || 'Venta'),
        estado: String(v.estado || ''),
        cliente: String(v.cliente || ''),
      }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch {
    return [];
  }
}

export async function anularVenta(id: string) {
  const res = await fetch('/api/ventas', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, estado: 'ANULADA' }),
  });
  if (!res.ok) throw new Error('No se pudo anular');
  pingLive();
}
