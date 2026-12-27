const PREFIJO = 'pos-cache:';

type Sobre<T> = { at: number; data: T };

export function leerLocal<T>(clave: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PREFIJO + clave);
    if (!raw) return null;
    const sobre = JSON.parse(raw) as Sobre<T>;
    return sobre && 'data' in sobre ? sobre.data : null;
  } catch {
    return null;
  }
}

export function guardarLocal(clave: string, data: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify({ at: Date.now(), data }));
  } catch {
    try {
      localStorage.removeItem(PREFIJO + clave);
    } catch {
      /* el disco local puede estar lleno */
    }
  }
}

export function borrarLocal(clave: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PREFIJO + clave);
  } catch {
    /* ignore */
  }
}

export function borrarCacheLocal() {
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIJO)) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
