import type { CanalGasto } from '@/lib/caja';

const KEY = 'posflow:ultimo-bolsillo';

export function leerUltimoBolsillo(fallback: CanalGasto = 'EFECTIVO'): CanalGasto {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = String(localStorage.getItem(KEY) || '').toUpperCase();
    if (
      raw === 'YAPE' ||
      raw === 'PLIN' ||
      raw === 'BANCO' ||
      raw === 'EFECTIVO' ||
      raw === 'TARJETA' ||
      raw === 'BCP' ||
      raw === 'BBVA' ||
      raw === 'INTERBANK'
    ) {
      return raw;
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

export function guardarUltimoBolsillo(canal: CanalGasto) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY, canal);
  } catch {
    /* ignore */
  }
}
