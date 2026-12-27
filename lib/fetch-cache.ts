/** Caché en memoria y en el equipo: la pantalla pinta aunque el internet vaya lento. */

import { guardarLocal, leerLocal } from '@/lib/cache-local';
import { fetchRed } from '@/lib/red';

type Entry = { at: number; data: unknown };

const store = new Map<string, Entry>();
const DEFAULT_TTL = 8_000;

export function readCache<T>(key: string, ttl = DEFAULT_TTL): T | null {
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > ttl) {
    store.delete(key);
    return null;
  }
  return hit.data as T;
}

export function writeCache(key: string, data: unknown) {
  store.set(key, { at: Date.now(), data });
  guardarLocal(key, data);
}

export function bustCache(prefix?: string) {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) store.delete(k);
  }
}

export async function cachedGetJson<T>(url: string, ttl = DEFAULT_TTL): Promise<T | null> {
  const fresco = (() => {
    const hit = store.get(url);
    if (hit && Date.now() - hit.at <= ttl) return hit.data as T;
    return null;
  })();
  if (fresco != null) return fresco;

  const respaldo = leerLocal<T>(url);

  try {
    const res = await fetchRed(url, { cache: 'no-store', timeoutMs: 18000, reintentos: 1 });
    if (!res.ok) return respaldo;
    const data = (await res.json()) as T;
    writeCache(url, data);
    return data;
  } catch {
    return respaldo;
  }
}
