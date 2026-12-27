import { borrarCacheLocal, borrarLocal, guardarLocal, leerLocal } from '@/lib/cache-local';

const CLAVE = 'sesion';

export type SesionLocal = {
  nombre: string;
  at: number;
};

export function leerSesionLocal(): SesionLocal | null {
  const data = leerLocal<SesionLocal>(CLAVE);
  if (!data || typeof data !== 'object') return null;
  return { nombre: String(data.nombre || ''), at: Number(data.at || 0) };
}

export function guardarSesionLocal(nombre: string) {
  guardarLocal(CLAVE, { nombre: String(nombre || ''), at: Date.now() });
}

export function borrarSesionLocal() {
  borrarLocal(CLAVE);
  borrarCacheLocal();
}
