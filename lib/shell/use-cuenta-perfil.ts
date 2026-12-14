'use client';

import { useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { leerNegocio } from '@/lib/negocio';
import { sesionNombreCache } from '@/components/dashboard/guarda-cuenta';

export type Perfil = { nombre: string; correo: string };

let perfilCache: Perfil = { nombre: '', correo: '' };

export function useCuentaPerfil() {
  const [perfil, setPerfil] = useState<Perfil>(() => ({
    nombre: perfilCache.nombre || sesionNombreCache() || '',
    correo: perfilCache.correo,
  }));

  useEffect(() => {
    const aplicar = (next: Perfil) => {
      perfilCache = next;
      setPerfil(next);
    };

    const cargar = () => {
      void leerNegocio().then((n) => {
        aplicar({
          ...perfilCache,
          nombre: n.nombre.trim() || perfilCache.nombre || sesionNombreCache(),
        });
      });
      // Solo pide sesión si aún no hay correo en caché.
      if (perfilCache.correo) return;
      void fetch('/api/sesion', { cache: 'force-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => {
          if (!s) return;
          aplicar({
            nombre: perfilCache.nombre || String(s.nombre || '').trim() || sesionNombreCache(),
            correo: String(s.correo || '').trim(),
          });
        })
        .catch(() => undefined);
    };
    cargar();
    return onLive(cargar, 400);
  }, []);

  return perfil;
}
