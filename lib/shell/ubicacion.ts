'use client';

import { useEffect, useState } from 'react';
import { normalizarUbicacion, type UbicacionActiva } from '@/lib/inventario/ubicacion';

export type { UbicacionActiva };

const KEY = 'posflow_ubicacion';

export function leerUbicacion(): UbicacionActiva {
  try {
    return normalizarUbicacion(localStorage.getItem(KEY));
  } catch {
    return 'Tienda';
  }
}

export function guardarUbicacion(u: UbicacionActiva) {
  try {
    localStorage.setItem(KEY, u);
    window.dispatchEvent(new Event('pos-ubicacion'));
  } catch {
    /* ignore */
  }
}

/** Misma ubicación en POS, admin y cobro. */
export function useUbicacion(): UbicacionActiva {
  const [u, setU] = useState<UbicacionActiva>('Tienda');

  useEffect(() => {
    const sync = () => setU(leerUbicacion());
    sync();
    window.addEventListener('pos-ubicacion', sync);
    return () => window.removeEventListener('pos-ubicacion', sync);
  }, []);

  return u;
}
