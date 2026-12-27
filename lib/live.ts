import { bustCache } from '@/lib/fetch-cache';
import { encolarEscritura, respuestaEnCola, sincronizarCola } from '@/lib/cola-red';
import { esFalloDeRed, fetchRed } from '@/lib/red';

const KEY = '__retailos_ping';
const EVENT = 'retailos-live';

export function pingLive() {
  if (typeof window === 'undefined') return;
  bustCache();
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Suscripción con debounce: evita tormentas de refetch al navegar/cobrar. */
export function onLive(cb: () => void, debounceMs = 160) {
  if (typeof window === 'undefined') return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    clearTimeout(timer);
    timer = setTimeout(() => cb(), debounceMs);
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) run();
  };
  window.addEventListener(EVENT, run);
  window.addEventListener('storage', onStorage);
  return () => {
    clearTimeout(timer);
    window.removeEventListener(EVENT, run);
    window.removeEventListener('storage', onStorage);
  };
}

function sePuedeEncolar(url: string) {
  return url.startsWith('/api/caja') || url.startsWith('/api/ventas');
}

export async function apiSend(url: string, method: 'POST' | 'PATCH', body: unknown) {
  const id =
    body && typeof body === 'object' && 'id' in body && (body as { id?: unknown }).id
      ? String((body as { id?: unknown }).id)
      : `${method}:${url}:${Date.now()}`;
  try {
    const res = await fetchRed(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeoutMs: 20000,
      reintentos: 1,
    });
    pingLive();
    void sincronizarCola();
    return res;
  } catch (error) {
    if (sePuedeEncolar(url) && esFalloDeRed(error)) {
      encolarEscritura({ id, url, method, body });
      pingLive();
      return respuestaEnCola(id);
    }
    throw error instanceof Error ? error : new Error('Internet lento. Inténtalo de nuevo.');
  }
}
