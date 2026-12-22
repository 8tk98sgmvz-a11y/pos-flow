import { diaNegocio, money, pct } from '@/lib/money';
import { resumenPnl, type ResumenPnl } from '@/lib/pnl';

export type Equilibrio = {
  gastos: number;
  margen: number;
  punto: number | null;
  seguridadSoles: number | null;
  seguridadPct: number | null;
  ventas: number;
  desde: string;
  hasta: string;
};

export function mesEnCurso() {
  const hasta = diaNegocio();
  return { desde: `${hasta.slice(0, 7)}-01`, hasta };
}

/** Gastos fijos ÷ margen de contribución. El margen ya viene del P&L. */
export function calcularEquilibrio(pnl: ResumenPnl, rango = mesEnCurso()): Equilibrio {
  const ventas = money(pnl.ventas);
  const gastos = money(pnl.gastos);
  const ratio = ventas > 0 ? pnl.utilidadBruta / ventas : 0;
  const punto = ratio > 0.0001 ? money(gastos / ratio) : null;
  const seguridadSoles = punto == null ? null : money(ventas - punto);
  const seguridadPct = punto == null || ventas <= 0 ? null : pct(ventas - punto, ventas);
  return {
    gastos,
    margen: pnl.margen,
    punto,
    seguridadSoles,
    seguridadPct,
    ventas,
    desde: rango.desde,
    hasta: rango.hasta,
  };
}

export async function equilibrioDelMes(): Promise<Equilibrio> {
  const rango = mesEnCurso();
  const pnl = await resumenPnl(rango);
  return calcularEquilibrio(pnl, rango);
}
