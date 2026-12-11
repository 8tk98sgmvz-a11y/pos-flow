import { leerPreferencias } from './preferencias';

export function margenCuadre(p = leerPreferencias()) {
  if (p.criterio !== 'margen') return 0;
  const n = Number(p.tolerancia);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
