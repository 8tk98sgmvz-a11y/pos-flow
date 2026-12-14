'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DrawerHost } from '@/components/shell/DrawerHost';
import { GlobalSearch } from '@/components/shell/GlobalSearch';
import { closeDrawer } from '@/lib/shell/drawer-bus';

/** Cache de sesión: un solo check; navegación sin refetch. */
let sesionOk = false;
let sesionNombre = '';
let sesionCheckedAt = 0;
const SESION_TTL = 5 * 60_000;

export function GuardaCuenta({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [lista, setLista] = useState(() => sesionOk);

  useEffect(() => {
    closeDrawer();
  }, [path]);

  useEffect(() => {
    let viva = true;

    if (sesionOk) {
      setLista(true);
      const fresco = Date.now() - sesionCheckedAt < SESION_TTL;
      if (fresco) return;
    }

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
        const nombre = String(data.nombre || '');
        sesionOk = true;
        sesionNombre = nombre;
        sesionCheckedAt = Date.now();
        if (!nombre.trim() && path !== '/ajustes' && path !== '/onboarding' && path !== '/login') {
          window.location.href = '/onboarding';
          return;
        }
        if (viva) setLista(true);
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
    // Solo al montar el shell: no revalidar en cada ruta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!lista && !sesionOk) {
    return (
      <div className="flex min-h-screen items-start justify-center bg-[#F6F6F7] px-4 pt-16">
        <div className="w-full max-w-md space-y-3">
          <div className="h-4 w-28 animate-pulse rounded-xl bg-[#E3E3E3]" />
          <div className="h-24 animate-pulse rounded-2xl border border-[#E3E3E3] bg-white" />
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
