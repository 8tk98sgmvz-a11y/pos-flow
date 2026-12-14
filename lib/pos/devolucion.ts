import { pingLive } from '@/lib/live';

export type ItemTicket = {
  productoId: string;
  nombre: string;
  sku: string;
  quantity: number;
  precio: number;
  costo: number;
  devuelto: number;
};

export type TicketDetalle = {
  id: string;
  createdAt: string;
  canal: string;
  descripcion: string;
  estado: string;
  cliente: string;
  ubicacion: string;
  montoTotal: number;
  partes: string;
  items: ItemTicket[];
};

export async function leerTicket(id: string): Promise<TicketDetalle | null> {
  const res = await fetch(`/api/ventas?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.venta) return null;
  const venta = data.venta as Record<string, unknown>;
  const devueltos = new Map<string, number>();
  for (const row of Array.isArray(data.devueltos) ? data.devueltos : []) {
    devueltos.set(String(row.productoId || ''), Number(row.qty || 0));
  }
  const items = (Array.isArray(data.items) ? data.items : []).map((item: Record<string, unknown>) => ({
    productoId: String(item.productoId || ''),
    nombre: String(item.nombre || 'Producto'),
    sku: String(item.sku || ''),
    quantity: Number(item.quantity || 0),
    precio: Number(item.precio || 0),
    costo: Number(item.costo || 0),
    devuelto: devueltos.get(String(item.productoId || '')) || 0,
  }));
  return {
    id: String(venta.id || ''),
    createdAt: String(venta.createdAt || ''),
    canal: String(venta.canal || 'EFECTIVO'),
    descripcion: String(venta.descripcion || ''),
    estado: String(venta.estado || ''),
    cliente: String(venta.cliente || ''),
    ubicacion: String(venta.ubicacion || 'Tienda'),
    montoTotal: Number(venta.montoTotal || 0),
    partes: String(venta.partes || ''),
    items,
  };
}

export async function registrarDevolucion(input: {
  ventaId: string;
  canal: string;
  nota?: string;
  lineas: { productoId: string; quantity: number; destino: 'stock' | 'merma' }[];
  cambios: { productoId: string; quantity: number }[];
}) {
  const res = await fetch('/api/devoluciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo registrar');
  pingLive();
  return data as { mensaje: string; neto: number; canal: string };
}
