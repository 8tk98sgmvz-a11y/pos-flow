'use client';

import { useEffect } from 'react';
import { leerPreferencias, type NivelCristal } from '@/lib/ajustes/preferencias';
import { applyTema, TEMA_OSCURO } from '@/lib/ajustes/tema';

const FILL: Record<NivelCristal, string> = {
  bajo: '#ffffff',
  medio: '#ffffff',
  alto: '#f6f6f7',
};

const FILL_OSCURO: Record<NivelCristal, string> = {
  bajo: TEMA_OSCURO.surface,
  medio: TEMA_OSCURO.surface,
  alto: TEMA_OSCURO.raised,
};

export function applyCristal() {
  const p = leerPreferencias();
  const root = document.documentElement;
  applyTema();
  const fill = p.modoOscuro ? FILL_OSCURO : FILL;
  root.style.setProperty('--ios-glass-bg', fill[p.cristal] || fill.medio);
  root.style.setProperty('--glass-fill', fill[p.cristal] || fill.medio);
  root.classList.toggle('glass-high-contrast', p.altoContraste);
}

export function useCristal() {
  useEffect(() => {
    applyCristal();
    const sync = () => applyCristal();
    window.addEventListener('pos-ajustes', sync);
    return () => window.removeEventListener('pos-ajustes', sync);
  }, []);
}
