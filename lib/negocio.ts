import { apiSend } from '@/lib/live';

export type Negocio = {
  nombre: string;
  ruc: string;
  whatsapp: string;
  yape: string;
};

const VACIO: Negocio = { nombre: '', ruc: '', whatsapp: '', yape: '' };

export async function leerNegocio(): Promise<Negocio> {
  try {
    const { cachedGetJson } = await import('@/lib/fetch-cache');
    const data = await cachedGetJson<Partial<Negocio>>('/api/negocio', 15_000);
    if (!data) return VACIO;
    return { ...VACIO, ...data };
  } catch {
    return VACIO;
  }
}

export function negocioListo(n: Negocio) {
  return n.nombre.trim().length > 0;
}

/** true si ya hay nombre. null si no se pudo leer, para no mandar al onboarding por un fallo. */
export async function negocioConfigurado(): Promise<boolean | null> {
  try {
    const { fetchRed } = await import('@/lib/red');
    const res = await fetchRed('/api/negocio', { cache: 'no-store', timeoutMs: 18000, reintentos: 1 });
    if (!res.ok) return null;
    const data = await res.json();
    return negocioListo({ ...VACIO, ...data });
  } catch {
    return null;
  }
}

export async function guardarNegocio(n: Negocio) {
  await apiSend('/api/negocio', 'POST', {
    nombre: n.nombre.trim(),
    ruc: n.ruc.trim(),
    whatsapp: n.whatsapp.trim(),
    yape: n.yape.trim(),
  });
}
