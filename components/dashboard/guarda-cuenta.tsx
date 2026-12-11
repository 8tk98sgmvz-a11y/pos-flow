'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DrawerHost } from '@/components/shell/DrawerHost';
import { GlobalSearch } from '@/components/shell/GlobalSearch';
import { closeDrawer } from '@/lib/shell/drawer-bus';

/** Cache de sesión: evita pantalla en blanco/negra al cambiar de ruta. */
let sesionOk = false;
let sesionNombre = '';

export function GuardaCuenta({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [lista, setLista] = useState(() => sesionOk);

  useEffect(() => {
    // Cierre limpio del cajón en cada navegación (sin overlay negro residual).
    closeDrawer();
  }, [path]);

  useEffect(() => {
    let viva = true;

    const aplicar = (nombre: string) => {
      sesionOk = true;
      sesionNombre = nombre;
      if (!nombre.trim() && path !== '/ajustes' && path !== '/onboarding' && path !== '/login') {
        window.location.href = '/onboarding';
        return;
      }
      if (viva) setLista(true);
    };

    if (sesionOk) setLista(true);

    void (async () => {
      try {
        const res = await fetch('/api/sesion', { cache: 'no-store' });
        if (!viva) return;
        if (!res.ok) {
          sesionOk = false;
          window.location.href = '/login';
          return;
        }
        const data = await res.json();
        aplicar(String(data.nombre || ''));
      } catch {
        if (viva && !sesionOk) {
          sesionOk = false;
          window.location.href = '/login';
        }
      }
    })();

    return () => {
      viva = false;
    };
  }, [path]);

  // Con sesión cacheada nunca bloqueamos el paint (Inicio / cajón / ajustes).
  if (!lista && !sesionOk) {
    return (
      <div className="flex min-h-screen items-start justify-center bg-[#F6F6F7] px-4 pt-16">
        <div className="w-full max-w-md space-y-3">
          <div className="h-4 w-28 animate-pulse rounded-xl bg-[#E3E3E3]" />
          <div className="h-24 animate-pulse rounded-2xl border border-[#E3E3E3] bg-white" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      <DrawerHost />
      <GlobalSearch />
    </>
  );
}

export function sesionNombreCache() {
  return sesionNombre;
}
