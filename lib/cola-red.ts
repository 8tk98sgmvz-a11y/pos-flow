import { guardarLocal, leerLocal } from '@/lib/cache-local';
import { marcarPendientes, fetchRed, esFalloDeRed } from '@/lib/red';

const CLAVE = 'cola-escrituras';

export type EscrituraCola = {
  id: string;
  url: string;
  method: 'POST' | 'PATCH';
  body: unknown;
  creado: string;
};

function leerCola(): EscrituraCola[] {
  const rows = leerLocal<EscrituraCola[]>(CLAVE);
  return Array.isArray(rows) ? rows : [];
}

function guardarCola(rows: EscrituraCola[]) {
  guardarLocal(CLAVE, rows);
  marcarPendientes(rows.length);
}

export function pendientesCola() {
  return leerCola().length;
}

export function encolarEscritura(item: Omit<EscrituraCola, 'creado'> & { creado?: string }) {
  const rows = leerCola().filter((row) => row.id !== item.id);
  rows.push({ ...item, creado: item.creado || new Date().toISOString() });
  guardarCola(rows);
}

let sincronizando = false;

export async function sincronizarCola() {
  if (typeof window === 'undefined' || sincronizando) return;
  const cola = leerCola();
  marcarPendientes(cola.length);
  if (!cola.length) return;
  sincronizando = true;
  try {
    const queda: EscrituraCola[] = [];
    for (const item of cola) {
      try {
        const res = await fetchRed(item.url, {
          method: item.method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.body),
          timeoutMs: 20000,
          reintentos: 1,
        });
        if (res.ok) {
          if (item.url.startsWith('/api/ventas')) {
            const { quitarPendiente } = await import('@/lib/optimistic');
            quitarPendiente(item.id);
          }
          continue;
        }
        if (res.status >= 500 || res.status === 408 || res.status === 429) {
          queda.push(item);
          continue;
        }
        queda.push(item);
      } catch (error) {
        queda.push(item);
        if (esFalloDeRed(error)) break;
      }
    }
    guardarCola(queda);
  } finally {
    sincronizando = false;
  }
}

export function respuestaEnCola(id: string) {
  return new Response(JSON.stringify({ ok: true, enCola: true, id }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
