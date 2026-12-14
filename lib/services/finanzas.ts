import { resumenPnl, soles, type ResumenPnl } from '@/lib/pnl';

/** Métricas unificadas (ventas cobradas, no fiados) desde tablas transaccionales. */
export async function metricasFinanzas(): Promise<ResumenPnl> {
  return resumenPnl();
}

export function formatSoles(n: number) {
  return soles(n);
}

export type { ResumenPnl };
