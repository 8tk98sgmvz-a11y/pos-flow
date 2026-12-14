import { cachedGetJson, readCache, writeCache } from '@/lib/fetch-cache';
import { esGastoOperativo } from '@/lib/flujo/naturaleza';
import { esFiado, money, pct } from '@/lib/money';

export type ResumenPnl = {
  ventas: number;
  costo: number;
  utilidadBruta: number;
  gastos: number;
  utilidadNeta: number;
  margen: number;
};

const PNL_KEY = 'pnl:v1';
const PNL_SS = 'posflow_pnl';

function calc(
  ventas: { montoTotal?: number; costoTotal?: number; canal?: string }[],
  caja: { monto?: number; tipo?: string; descripcion?: string }[]
): ResumenPnl {
  const cobradas = ventas.filter((v) => !esFiado(v.canal));
  const ventasT = money(cobradas.reduce((a, v) => a + Number(v.montoTotal || 0), 0));
  const costo = money(cobradas.reduce((a, v) => a + Number(v.costoTotal || 0), 0));
  const gastos = money(
    caja
      .filter((x) => esGastoOperativo(x.descripcion, x.tipo))
      .reduce((a, g) => a + Number(g.monto || 0), 0)
  );
  const utilidadBruta = money(ventasT - costo);
  const utilidadNeta = money(utilidadBruta - gastos);
  return {
    ventas: ventasT,
    costo,
    utilidadBruta,
    gastos,
    utilidadNeta,
    margen: pct(utilidadBruta, ventasT),
  };
}

export function readPnlCache(): ResumenPnl | null {
  const mem = readCache<ResumenPnl>(PNL_KEY, 15_000);
  if (mem) return mem;
  try {
    const raw = sessionStorage.getItem(PNL_SS);
    if (raw) return JSON.parse(raw) as ResumenPnl;
  } catch {
    /* ignore */
  }
  return null;
}

export async function resumenPnl(): Promise<ResumenPnl> {
  const cached = readPnlCache();
  const [ventas, caja] = await Promise.all([
    cachedGetJson<{ montoTotal?: number; costoTotal?: number; canal?: string }[]>('/api/ventas', 8_000),
    cachedGetJson<{ monto?: number; tipo?: string; descripcion?: string }[]>('/api/caja', 8_000),
  ]);
  if (!ventas && !caja && cached) return cached;
  const next = calc(Array.isArray(ventas) ? ventas : [], Array.isArray(caja) ? caja : []);
  writeCache(PNL_KEY, next);
  try {
    sessionStorage.setItem(PNL_SS, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function soles(n: number) {
  return `S/ ${Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
