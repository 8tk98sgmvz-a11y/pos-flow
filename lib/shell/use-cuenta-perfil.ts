'use client';

import { useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { leerNegocio } from '@/lib/negocio';

export type Perfil = { nombre: string; correo: string };

export function useCuentaPerfil() {
  const [perfil, setPerfil] = useState<Perfil>({ nombre: '', correo: '' });

  useEffect(() => {
    const cargar = () => {
      void leerNegocio().then((n) => {
        setPerfil((p) => ({ ...p, nombre: n.nombre.trim() || p.nombre }));
      });
      void fetch('/api/sesion', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => {
          if (!s) return;
          setPerfil((p) => ({
            nombre: p.nombre || String(s.nombre || '').trim(),
            correo: String(s.correo || '').trim(),
          }));
        })
        .catch(() => undefined);
    };
    cargar();
    return onLive(cargar);
  }, []);

  return perfil;
}
