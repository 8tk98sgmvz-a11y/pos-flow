import type { CuentaPorCobrar } from '@/lib/cxc';
import { apiSend } from '@/lib/live';

export async function listarFiadosAbiertos(): Promise<CuentaPorCobrar[]> {
  try {
    const res = await fetch('/api/cxc?estado=ABIERTA');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Todas las cuentas (ABIERTA + PAGADA) para filtros Clientes. */
export async function listarFiadosTodos(): Promise<CuentaPorCobrar[]> {
  try {
    const res = await fetch('/api/cxc', { cache: 'no-store' });
    if (!res.ok) return listarFiadosAbiertos();
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return listarFiadosAbiertos();
  }
}

export async function marcarFiadoPagado(id: string) {
  await apiSend('/api/cxc', 'PATCH', { id, estado: 'PAGADA' });
}

export async function guardarTelefonoFiado(id: string, telefono: string) {
  await apiSend('/api/cxc', 'POST', { id, telefono });
}

export async function registrarFiadoAbierto(input: {
  cliente: string;
  descripcion: string;
  monto: number;
}) {
  const { registrarFiado } = await import('@/lib/cxc');
  await registrarFiado(input);
}
