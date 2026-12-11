import { apiSend } from '@/lib/live';

export type Transferencia = {
  id: string;
  createdAt: string;
  origen: string;
  destino: string;
  sku: string;
  codigo: string;
  cantidad: number;
  nota: string;
  estado: string;
};

export async function listarTransferencias(): Promise<Transferencia[]> {
  try {
    const res = await fetch('/api/transferencias', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function crearTransferencia(input: {
  origen: string;
  destino: string;
  sku?: string;
  codigo?: string;
  cantidad?: number;
  nota?: string;
}): Promise<Transferencia> {
  const res = await apiSend('/api/transferencias', 'POST', input);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo registrar');
  }
  return (await res.json()) as Transferencia;
}
