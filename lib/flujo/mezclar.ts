import type { PendienteFlujo, VentaFlujo } from './tipos';

export function mezclarPendientes(ventas: VentaFlujo[], pendientes: PendienteFlujo[]): VentaFlujo[] {
  const ids = new Set(ventas.map((v) => v.id));
  const extra = pendientes
    .filter((p) => !ids.has(p.id))
    .map((p) => ({
      id: p.id,
      createdAt: p.createdAt,
      montoTotal: p.montoTotal,
      canal: p.canal,
      descripcion: p.descripcion,
      cliente: p.cliente,
      partes: p.partes,
    }));
  return [...extra, ...ventas].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}
