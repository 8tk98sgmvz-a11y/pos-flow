'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DrawerHost } from '@/components/shell/DrawerHost';
import { GlobalSearch } from '@/components/shell/GlobalSearch';
import { closeDrawer } from '@/lib/shell/drawer-bus';
import { fetchRed } from '@/lib/red';
import { guardarSesionLocal, leerSesionLocal, borrarSesionLocal } from '@/lib/sesion-local';

/** Cache de sesión: un solo check; navegación sin refetch. */
let sesionOk = false;
let sesionNombre = '';
let sesionCheckedAt = 0;
const SESION_TTL = 5 * 60_000;

function sesionGuardada() {
  const local = leerSesionLocal();
  if (!local) return false;
  sesionOk = true;
  sesionNombre = local.nombre;
  return true;
}

export function GuardaCuenta({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [lista, setLista] = useState(() => sesionOk || !!leerSesionLocal());
  const [sinRed, setSinRed] = useState(false);

  useEffect(() => {
    closeDrawer();
  }, [path]);

  useEffect(() => {
    let viva = true;

    if (sesionGuardada()) setLista(true);

    if (sesionOk) {
      const fresco = Date.now() - sesionCheckedAt < SESION_TTL;
      if (fresco && sesionCheckedAt) return;
    }

    void (async () => {
      try {
        const res = await fetchRed('/api/sesion', { cache: 'no-store', timeoutMs: 20000, reintentos: 1 });
        if (!viva) return;
        if (res.status === 401) {
          sesionOk = false;
          borrarSesionLocal();
          window.location.href = '/login';
          return;
        }
        if (!res.ok) {
          if (sesionGuardada()) {
            setLista(true);
            setSinRed(true);
            return;
          }
          setSinRed(true);
          return;
        }
        const data = await res.json();
        const nombre = String(data.nombre || '');
        sesionOk = true;
        sesionNombre = nombre;
        sesionCheckedAt = Date.now();
        guardarSesionLocal(nombre);
        setSinRed(false);
        if (!nombre.trim() && path !== '/ajustes' && path !== '/onboarding' && path !== '/login') {
          window.location.href = '/onboarding';
          return;
        }
        if (viva) setLista(true);
      } catch {
        if (!viva) return;
        if (sesionGuardada()) {
          setLista(true);
          setSinRed(true);
          return;
        }
        setSinRed(true);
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
          {sinRed ? (
            <div className="rounded-2xl border border-[#E3E3E3] bg-white px-4 py-3">
              <p className="text-[14px] font-medium text-[#1A1A1A]">Internet lento</p>
              <p className="mt-1 text-[13px] text-[#616161]">
                No se pudo confirmar la sesión. Revisa la conexión e inténtalo de nuevo.
              </p>
              <button
                type="button"
                className="mt-3 h-10 rounded-xl bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white"
                onClick={() => window.location.reload()}
              >
                Reintentar
              </button>
            </div>
          ) : null}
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
