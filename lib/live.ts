import { bustCache } from '@/lib/fetch-cache';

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

export async function apiSend(url: string, method: 'POST' | 'PATCH', body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  pingLive();
  return res;
}
