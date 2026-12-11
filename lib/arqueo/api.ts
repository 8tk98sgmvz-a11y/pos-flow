import type { ArqueoCierre } from './calcular';

export async function listarCierres(): Promise<ArqueoCierre[]> {
  try {
    const res = await fetch('/api/arqueo');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function leerSistema(): Promise<number> {
  try {
    const res = await fetch('/api/resumen', { cache: 'no-store' });
    const data = res.ok ? await res.json() : {};
    return Number(data?.sistema || 0);
  } catch {
    return 0;
  }
}

export async function enviarArqueo(body: { declarado: number; sistema: number; diferencia: number }) {
  const { apiSend } = await import('@/lib/live');
  await apiSend('/api/arqueo', 'POST', body);
}
