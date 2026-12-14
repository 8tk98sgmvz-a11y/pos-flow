/** Caché en memoria de corta vida para GETs: navegación < 0.5s. */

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
  const cached = readCache<T>(url, ttl);
  if (cached != null) return cached;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as T;
    writeCache(url, data);
    return data;
  } catch {
    return null;
  }
}
