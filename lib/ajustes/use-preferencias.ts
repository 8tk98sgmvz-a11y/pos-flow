'use client';

import { useEffect, useState } from 'react';
import { setSonidoFiltro } from '@/lib/sonido';
import { guardarPreferencias, leerPreferencias, PREFERENCIAS_BASE, type Preferencias } from './preferencias';
import { applyCristal } from '@/lib/shell/use-cristal';

export function usePreferencias() {
  const [p, setP] = useState<Preferencias>(PREFERENCIAS_BASE);

  useEffect(() => {
    const actual = leerPreferencias();
    setP(actual);
    setSonidoFiltro(actual.sonido);
    applyCristal();
  }, []);

  const poner = (parcial: Partial<Preferencias>) => {
    setP((prev) => {
      const next = { ...prev, ...parcial };
      guardarPreferencias(next);
      if ('sonido' in parcial) setSonidoFiltro(next.sonido);
      if ('modoOscuro' in parcial) applyCristal();
      return next;
    });
  };

  return { p, poner };
}
