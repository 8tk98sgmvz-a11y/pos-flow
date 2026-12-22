import { pingLive } from '@/lib/live';
import { money } from '@/lib/money';
import type { MovimientoCaja } from '@/lib/caja';

const KEY = 'posflow_pending_caja';

export function leerCajaPendiente(): MovimientoCaja[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function guardar(rows: MovimientoCaja[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(rows));
  } catch {
    /* ignore */
  }
  pingLive();
}

export function anotarCajaPendiente(mov: MovimientoCaja) {
  const row = { ...mov, monto: money(mov.monto) };
  guardar(leerCajaPendiente().filter((p) => p.id !== row.id).concat(row));
}

export function quitarCajaPendiente(id: string) {
  guardar(leerCajaPendiente().filter((p) => p.id !== id));
}

export function olvidarCajaConfirmada(ids: Set<string>) {
  const actuales = leerCajaPendiente();
  const quedan = actuales.filter((p) => !ids.has(p.id));
  if (quedan.length === actuales.length) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(quedan));
  } catch {
    /* ignore */
  }
}

export function mezclarCajaPendiente(caja: MovimientoCaja[], pendientes: MovimientoCaja[]) {
  const ids = new Set(caja.map((row) => row.id));
  const extra = pendientes.filter((row) => !ids.has(row.id));
  return [...extra, ...caja].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}
