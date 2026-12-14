import { apiSend, pingLive } from '@/lib/live';

export async function crearTransferencia(input: {
  origen: string;
  destino: string;
  sku?: string;
  codigo?: string;
  cantidad?: number;
  nota?: string;
}) {
  const res = await apiSend('/api/transferencias', 'POST', input);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo transferir');
  }
  pingLive();
  return res.json();
}

export async function listarTransferencias() {
  try {
    const res = await fetch('/api/transferencias', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
