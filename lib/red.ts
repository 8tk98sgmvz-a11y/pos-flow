export const EVENTO_RED = 'pos-red';

export type EstadoRed = {
  enLinea: boolean;
  lenta: boolean;
  pendientes: number;
};

let lenta = false;
let pendientes = 0;

export function leerEstadoRed(): EstadoRed {
  const enLinea = typeof navigator === 'undefined' ? true : navigator.onLine;
  return { enLinea, lenta: lenta || !enLinea, pendientes };
}

function avisar() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(EVENTO_RED));
}

export function marcarRedLenta(valor: boolean) {
  if (lenta === valor) return;
  lenta = valor;
  avisar();
}

export function marcarPendientes(n: number) {
  if (pendientes === n) return;
  pendientes = n;
  avisar();
}

export function esFalloDeRed(error: unknown) {
  if (!error) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = error instanceof Error ? error.message : String(error);
  return /failed to fetch|network|timeout|abort|internet|load failed|fetch/i.test(msg);
}

function espera(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchRed(
  input: RequestInfo | URL,
  init: RequestInit & { timeoutMs?: number; reintentos?: number } = {}
): Promise<Response> {
  const { timeoutMs = 18000, reintentos = 1, ...rest } = init;
  let ultimo: unknown;

  for (let intento = 0; intento <= reintentos; intento++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const inicio = Date.now();
    try {
      const res = await fetch(input, { ...rest, signal: rest.signal ?? ctrl.signal });
      marcarRedLenta(Date.now() - inicio > 2500);
      return res;
    } catch (error) {
      ultimo = error;
      marcarRedLenta(true);
      if (intento < reintentos) await espera(350 * (intento + 1));
    } finally {
      clearTimeout(timer);
    }
  }

  throw ultimo instanceof Error ? ultimo : new Error('Internet lento');
}

export function onEstadoRed(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  const run = () => cb();
  window.addEventListener(EVENTO_RED, run);
  window.addEventListener('online', run);
  window.addEventListener('offline', run);
  return () => {
    window.removeEventListener(EVENTO_RED, run);
    window.removeEventListener('online', run);
    window.removeEventListener('offline', run);
  };
}
