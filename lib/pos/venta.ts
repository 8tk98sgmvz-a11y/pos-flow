import { diaNegocio } from '@/lib/money';
import { anularVentaServicio, registrarVenta } from '@/lib/services/venta';
import type { ItemCarrito, VentaHoy } from './tipos';

/** Compat: delega al servicio único atómico. */
export async function postVenta(
  id: string,
  createdAt: string,
  canal: string,
  descripcion: string,
  items: ItemCarrito[],
  montoTotal: number,
  costo: number,
  cliente = '',
  extra?: { fiado?: { cliente: string; telefono?: string }; tarjetaCodigo?: string }
) {
  return registrarVenta({
    id,
    createdAt,
    canal,
    descripcion,
    items,
    montoTotal,
    costoTotal: costo,
    cliente,
    fiado: extra?.fiado,
    tarjetaCodigo: extra?.tarjetaCodigo,
  });
}

export async function listarVentasHoy(): Promise<VentaHoy[]> {
  try {
    const { cachedGetJson } = await import('@/lib/fetch-cache');
    const rows = await cachedGetJson<Array<VentaHoy & { estado?: string }>>('/api/ventas', 6_000);
    if (!Array.isArray(rows)) return [];
    const hoy = diaNegocio();
    return rows
      .filter((v: VentaHoy) => diaNegocio(v.createdAt) === hoy)
      .filter((v: VentaHoy) => String(v.estado || '').toUpperCase() !== 'ESPERA_PAGO')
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
  await anularVentaServicio(id);
}
