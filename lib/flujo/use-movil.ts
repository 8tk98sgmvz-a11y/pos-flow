'use client';

import { useEffect, useState } from 'react';

const QUERY = '(max-width: 767px)'; // debajo de `md` de Tailwind

function leerMovil() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(QUERY).matches;
}

/** true solo en celular/tablet angosta. PC nunca entra aquí. */
export function useMovil() {
  const [movil, setMovil] = useState(leerMovil);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const sync = () => setMovil(mq.matches);
    sync();
    setListo(true);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return { movil, listo };
}
