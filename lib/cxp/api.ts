import type { CuentaPorPagar } from '@/lib/cxp';
import { apiSend } from '@/lib/live';

export async function listarPorPagarAbiertas(): Promise<CuentaPorPagar[]> {
  try {
    const res = await fetch('/api/cxp?estado=ABIERTA');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function registrarPorPagarAbierta(input: {
  proveedor: string;
  descripcion: string;
  monto: number;
}) {
  await apiSend('/api/cxp', 'POST', input);
}

export async function marcarPorPagarPagada(id: string) {
  await apiSend('/api/cxp', 'PATCH', { id, estado: 'PAGADA' });
}
