'use client';

import { useSyncExternalStore } from 'react';

/** Breakpoint `md` de Tailwind (768px): PC vs App. */
const QUERY = '(min-width: 768px)';

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getSnapshot() {
  return window.matchMedia(QUERY).matches;
}

/** SSR: asume PC para no montar dock móvil en HTML de escritorio. */
function getServerSnapshot() {
  return true;
}

/**
 * Un solo modo de chrome a la vez.
 * Evita montar PcTopBar + AppTopBar juntos (acciones duplicadas / sticky roto al redimensionar).
 */
export function useShellMode(): 'pc' | 'app' {
  const isPc = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return isPc ? 'pc' : 'app';
}
