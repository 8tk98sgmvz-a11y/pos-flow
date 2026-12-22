import { encabezadoSupervisor } from '@/lib/supervisor';
import type { ArqueoCierre } from './calcular';

export type ResultadoCierre = {
  declarado: number;
  sistema: number;
  diferencia: number;
  resultado: 'exacto' | 'sobrante' | 'faltante';
};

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

export async function enviarArqueo(declarado: number, motivo = ''): Promise<ResultadoCierre> {
  const res = await fetch('/api/arqueo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...encabezadoSupervisor() },
    body: JSON.stringify({ declarado, motivo }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 409 && data.requiereMotivo) {
    const falta = new Error(data.error || 'Escribe el motivo del descuadre') as Error & {
      cierre?: ResultadoCierre;
    };
    falta.cierre = {
      declarado: Number(data.declarado || 0),
      sistema: Number(data.sistema || 0),
      diferencia: Number(data.diferencia || 0),
      resultado: data.resultado === 'sobrante' || data.resultado === 'faltante' ? data.resultado : 'exacto',
    };
    throw falta;
  }
  if (!res.ok) throw new Error(data.error || 'No se pudo cerrar la caja');
  const { pingLive } = await import('@/lib/live');
  pingLive();
  return {
    declarado: Number(data.declarado || 0),
    sistema: Number(data.sistema || 0),
    diferencia: Number(data.diferencia || 0),
    resultado: data.resultado === 'sobrante' || data.resultado === 'faltante' ? data.resultado : 'exacto',
  };
}
