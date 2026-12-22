import { cachedGetJson, readCache, writeCache } from '@/lib/fetch-cache';
import { money, pct } from '@/lib/money';

export type ResumenPnl = {
  ventas: number;
  costo: number;
  utilidadBruta: number;
  gastos: number;
  utilidadNeta: number;
  margen: number;
  comisiones: number;
};

const PNL_KEY = 'pnl:v2';
const PNL_SS = 'posflow_pnl';

const EMPTY: ResumenPnl = {
  ventas: 0,
  costo: 0,
  utilidadBruta: 0,
  gastos: 0,
  utilidadNeta: 0,
  margen: 0,
  comisiones: 0,
};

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

type CifrasPnl = {
  ventas?: number;
  costo?: number;
  utilidadBruta?: number;
  gastos?: number;
  utilidadNeta?: number;
  comisiones?: number;
};

function armarPnl(fuente: CifrasPnl): ResumenPnl {
  const ventas = money(Number(fuente.ventas || 0));
  const costo = money(Number(fuente.costo || 0));
  const utilidadBruta = money(Number(fuente.utilidadBruta ?? ventas - costo));
  const gastos = money(Number(fuente.gastos || 0));
  const utilidadNeta = money(Number(fuente.utilidadNeta ?? utilidadBruta - gastos));
  return {
    ventas,
    costo,
    utilidadBruta,
    gastos,
    utilidadNeta,
    margen: pct(utilidadBruta, ventas),
    comisiones: money(Number(fuente.comisiones || 0)),
  };
}

export async function resumenPnl(rango?: { desde: string; hasta: string }): Promise<ResumenPnl> {
  const query = rango ? `?desde=${encodeURIComponent(rango.desde)}&hasta=${encodeURIComponent(rango.hasta)}` : '';
  const cacheKey = rango ? `${PNL_KEY}:${rango.desde}:${rango.hasta}` : PNL_KEY;
  const cached = readCache<ResumenPnl>(cacheKey, 15_000) || (!rango ? readPnlCache() : null);
  const libro = await cachedGetJson<{ resultados?: CifrasPnl; periodo?: CifrasPnl }>(`/api/ledger${query}`, 8_000);
  const fuente = rango ? libro?.periodo : libro?.resultados;
  if (!fuente) return cached || EMPTY;
  const next = armarPnl(fuente);
  writeCache(cacheKey, next);
  if (!rango) {
    try {
      sessionStorage.setItem(PNL_SS, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return next;
}

export function soles(n: number) {
  return `S/ ${Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
