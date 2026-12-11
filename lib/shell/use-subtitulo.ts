'use client';

import { useEffect, useState } from 'react';
import { leerPreferencias } from '@/lib/ajustes/preferencias';
import { useCuentaPerfil } from './use-cuenta-perfil';

export function useSubtitulo() {
  const perfil = useCuentaPerfil();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const sync = () => setVisible(leerPreferencias().mostrarNombre);
    sync();
    window.addEventListener('pos-ajustes', sync);
    return () => window.removeEventListener('pos-ajustes', sync);
  }, []);

  return visible ? perfil.nombre || undefined : undefined;
}
