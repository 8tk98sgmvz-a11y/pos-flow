'use client';

import { useEffect } from 'react';
import { applyCristal } from '@/lib/shell/use-cristal';

export function TemaBoot() {
  useEffect(() => {
    applyCristal();
    const sync = () => applyCristal();
    window.addEventListener('pos-ajustes', sync);
    return () => window.removeEventListener('pos-ajustes', sync);
  }, []);
  return null;
}
