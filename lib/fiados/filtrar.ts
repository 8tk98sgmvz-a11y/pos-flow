import type { CuentaPorCobrar } from '@/lib/cxc';

export function fiadosAbiertos(rows: CuentaPorCobrar[]) {
  return rows.filter((r) => r.estado === 'ABIERTA');
}

export function totalFiados(abiertas: CuentaPorCobrar[]) {
  return abiertas.reduce((a, r) => a + Number(r.monto || 0), 0);
}

export function filtrarFiados(rows: CuentaPorCobrar[], abiertas: CuentaPorCobrar[], q: string) {
  const s = q.trim().toLowerCase();
  const base = s ? rows : abiertas;
  if (!s) return base;
  return base.filter(
    (r) => r.cliente.toLowerCase().includes(s) || r.descripcion.toLowerCase().includes(s)
  );
}
