'use client';

import { useEffect } from 'react';
import { leerPreferencias, type NivelCristal } from '@/lib/ajustes/preferencias';

const FILL: Record<NivelCristal, string> = {
  bajo: '#ffffff',
  medio: '#ffffff',
  alto: '#f6f6f7',
};

export function applyCristal() {
  const p = leerPreferencias();
  const root = document.documentElement;
  root.style.setProperty('--ios-glass-bg', FILL[p.cristal] || FILL.medio);
  root.style.setProperty('--glass-fill', FILL[p.cristal] || FILL.medio);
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
