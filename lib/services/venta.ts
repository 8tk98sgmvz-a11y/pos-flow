import { pingLive } from '@/lib/live';
import type { ItemCarrito } from '@/lib/pos/tipos';
import { encabezadoSupervisor } from '@/lib/supervisor';

export type CobrarInput = {
  id?: string;
  createdAt?: string;
  canal: string;
  descripcion: string;
  items: ItemCarrito[];
  montoTotal: number;
  costoTotal: number;
  cliente?: string;
  /** Fiado atómico: CxC en la misma tx del servidor. */
  fiado?: { cliente: string; telefono?: string };
  /** Canje de tarjeta de regalo en la misma tx. */
  tarjetaCodigo?: string;
  /** Depósito del que sale el stock. */
  ubicacion?: string;
  /** Cobro dividido. Cada parte entra a su bolsillo. */
  partes?: { canal: string; monto: number }[];
};

export async function registrarVenta(input: CobrarInput) {
  const id = input.id || `v-${Date.now()}`;
  const createdAt = input.createdAt || new Date().toISOString();
  const res = await fetch('/api/ventas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      createdAt,
      montoTotal: input.montoTotal,
      costoTotal: input.costoTotal,
      canal: input.canal,
      descripcion: input.descripcion,
      cliente: input.cliente || input.fiado?.cliente || '',
      fiado: input.fiado || undefined,
      tarjetaCodigo: input.tarjetaCodigo || undefined,
      ubicacion: input.ubicacion || 'Tienda',
      partes: input.partes,
      items: input.items.map((i) => ({
        productoId: i.id,
        nombre: i.nombre,
        sku: i.sku,
        quantity: i.quantity,
        precio: i.precio,
        costo: i.costo,
      })),
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo registrar la venta');
  }
  pingLive();
  return res.json();
}

export async function anularVentaServicio(id: string) {
  const res = await fetch('/api/ventas', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...encabezadoSupervisor() },
    body: JSON.stringify({ id, estado: 'ANULADA' }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo anular');
  }
  pingLive();
}
