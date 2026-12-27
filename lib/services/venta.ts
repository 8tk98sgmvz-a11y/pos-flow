import { pingLive } from '@/lib/live';
import type { ItemCarrito } from '@/lib/pos/tipos';
import { encabezadoSupervisor } from '@/lib/supervisor';
import { encolarEscritura } from '@/lib/cola-red';
import { esFalloDeRed, fetchRed } from '@/lib/red';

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
  const payload = {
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
  };

  const guardarLocal = () => {
    encolarEscritura({ id, url: '/api/ventas', method: 'POST', body: payload });
    pingLive();
    return { id, enCola: true };
  };

  let res: Response;
  try {
    res = await fetchRed('/api/ventas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      timeoutMs: 20000,
      reintentos: 1,
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (esFalloDeRed(error)) return guardarLocal();
    throw error;
  }

  if (res.status >= 500 || res.status === 408) return guardarLocal();
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo registrar la venta');
  }
  pingLive();
  return res.json();
}

export async function anularVentaServicio(id: string) {
  const res = await fetchRed('/api/ventas', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...encabezadoSupervisor() },
    body: JSON.stringify({ id, estado: 'ANULADA' }),
    timeoutMs: 20000,
    reintentos: 1,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo anular');
  }
  pingLive();
}
