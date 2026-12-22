import { cachedGetJson } from '@/lib/fetch-cache';
import { computeRealMargin } from '@/lib/finance/margin';
import { mesEnCurso } from '@/lib/finanzas/equilibrio';
import { money, pct } from '@/lib/money';
import { resumenPnl } from '@/lib/pnl';

export type Ratios = {
  margenBruto: number | null;
  margenNeto: number | null;
  margenContribucion: number | null;
  rotacion: number | null;
  diasCxc: number | null;
  diasCxp: number | null;
  desde: string;
  hasta: string;
};

/** Costo de lo vendido ÷ inventario actual. */
export function rotacionInventario(costo: number, inventario: number) {
  const base = money(inventario);
  const vendido = money(costo);
  if (base <= 0 || vendido <= 0) return null;
  return money(vendido / base);
}

function diasDelRango(desde: string, hasta: string) {
  const a = Date.parse(`${desde}T17:00:00.000Z`);
  const b = Date.parse(`${hasta}T17:00:00.000Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 1;
  return Math.round((b - a) / 86_400_000) + 1;
}

export async function ratiosDelMes(): Promise<Ratios> {
  const rango = mesEnCurso();
  const query = `?desde=${encodeURIComponent(rango.desde)}&hasta=${encodeURIComponent(rango.hasta)}`;
  const [pnl, libro] = await Promise.all([
    resumenPnl(rango),
    cachedGetJson<{
      saldos?: { inventario?: number; cxc?: number; cxp?: number };
      periodo?: { comisiones?: number; fiados?: number; costo?: number; ventas?: number };
    }>(`/api/ledger${query}`, 8_000),
  ]);

  const ventas = money(pnl.ventas);
  const costo = money(pnl.costo);
  const comisiones = money(Number(libro?.periodo?.comisiones ?? pnl.comisiones ?? 0));
  const contrib = computeRealMargin({
    ingresoCobrado: ventas,
    costoReal: costo,
    comisionPasarela: comisiones,
  });
  const inventario = money(Number(libro?.saldos?.inventario || 0));
  const cxc = money(Number(libro?.saldos?.cxc || 0));
  const cxp = money(Number(libro?.saldos?.cxp || 0));
  const dias = diasDelRango(rango.desde, rango.hasta);

  return {
    margenBruto: ventas > 0 ? pnl.margen : null,
    margenNeto: ventas > 0 ? pct(pnl.utilidadNeta, ventas) : null,
    margenContribucion:
      ventas > 0 && !contrib.costoPendiente && contrib.margenNeto != null ? pct(contrib.margenNeto, ventas) : null,
    rotacion: rotacionInventario(costo, inventario),
    diasCxc: cxc > 0 && ventas > 0 ? money((cxc / ventas) * dias) : null,
    diasCxp: cxp > 0 && costo > 0 ? money((cxp / costo) * dias) : null,
    desde: rango.desde,
    hasta: rango.hasta,
  };
}
