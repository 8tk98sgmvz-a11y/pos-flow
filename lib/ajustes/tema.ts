import { leerPreferencias } from './preferencias';

export const TEMA_OSCURO = {
  bg: '#050607',
  surface: '#0C0E11',
  raised: '#14171C',
  hover: '#1A1E24',
  border: '#2A3038',
  fg: '#F4F0E8',
  muted: '#A8A39A',
  accent: '#3DDC97',
  onAccent: '#06140E',
} as const;

export function temaOscuroActivo() {
  if (typeof window === 'undefined') return false;
  return leerPreferencias().modoOscuro;
}

export function applyTema() {
  if (typeof document === 'undefined') return;
  const oscuro = temaOscuroActivo();
  const root = document.documentElement;
  root.classList.toggle('dark', oscuro);
  root.dataset.theme = oscuro ? 'dark' : 'light';
  root.style.colorScheme = oscuro ? 'dark' : 'light';
}
