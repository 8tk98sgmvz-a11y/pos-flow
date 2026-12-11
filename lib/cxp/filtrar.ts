import type { CuentaPorPagar } from '@/lib/cxp';

export function cxpAbiertas(rows: CuentaPorPagar[]) {
  return rows.filter((r) => r.estado === 'ABIERTA');
}

export function totalCxp(abiertas: CuentaPorPagar[]) {
  return abiertas.reduce((a, r) => a + Number(r.monto || 0), 0);
}

export function filtrarCxp(rows: CuentaPorPagar[], abiertas: CuentaPorPagar[], q: string) {
  const s = q.trim().toLowerCase();
  const base = s ? rows : abiertas;
  if (!s) return base;
  return base.filter(
    (r) => r.proveedor.toLowerCase().includes(s) || r.descripcion.toLowerCase().includes(s)
  );
}
