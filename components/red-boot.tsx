'use client';

import { useEffect } from 'react';
import { pendientesCola, sincronizarCola } from '@/lib/cola-red';
import { marcarPendientes } from '@/lib/red';
import { EstadoRed } from '@/components/shell/EstadoRed';

export function RedBoot() {
  useEffect(() => {
    marcarPendientes(pendientesCola());
    void sincronizarCola();

    const sync = () => void sincronizarCola();
    window.addEventListener('online', sync);
    const timer = window.setInterval(sync, 12_000);

    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }

    return () => {
      window.removeEventListener('online', sync);
      window.clearInterval(timer);
    };
  }, []);

  return <EstadoRed />;
}
