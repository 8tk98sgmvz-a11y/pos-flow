import { CUENTAS_BANCO, type CuentaBanco } from '@/lib/cuentas-banco';

/** Mapa único de Flujo de Caja. Cada botón del hub apunta aquí. */
export const FLUJO_RUTAS = {
  hub: '/flujo-de-caja',
  movimientos: '/flujo-de-caja/movimientos',
  filtrar: '/flujo-de-caja/movimientos/filtrar',
  porLiquidar: '/flujo-de-caja/por-liquidar',
  comisiones: '/flujo-de-caja/comisiones',
  fiados: '/cuentas?tab=cobrar',
  arqueo: '/arqueo',
  finanzas: '/flujo-de-caja/finanzas',
} as const;

export function rutaCuentaFlujo(cuenta: CuentaBanco) {
  return `/flujo-de-caja/cuentas/${cuenta.toLowerCase()}`;
}

export function cuentaDesdeSlug(slug: string): CuentaBanco | null {
  const id = String(slug || '').trim().toUpperCase();
  return CUENTAS_BANCO.some((c) => c.id === id) ? (id as CuentaBanco) : null;
}

export function fichaCuenta(cuenta: CuentaBanco) {
  return CUENTAS_BANCO.find((c) => c.id === cuenta) || CUENTAS_BANCO[0];
}
