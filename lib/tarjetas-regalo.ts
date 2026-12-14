import { apiSend } from '@/lib/live';

export type TarjetaRegalo = {
  id: string;
  createdAt: string;
  codigo: string;
  saldo: number;
  estado: string;
  nota: string;
};

export async function listarTarjetas(): Promise<TarjetaRegalo[]> {
  try {
    const res = await fetch('/api/tarjetas-regalo', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function emitirTarjeta(input: {
  codigo: string;
  saldo: number;
  nota?: string;
}): Promise<TarjetaRegalo> {
  const res = await apiSend('/api/tarjetas-regalo', 'POST', input);
  if (res.status === 409) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Código duplicado');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo emitir');
  }
  return (await res.json()) as TarjetaRegalo;
}

export async function buscarTarjeta(codigo: string): Promise<TarjetaRegalo | null> {
  const c = String(codigo || '').trim();
  if (!c) return null;
  try {
    const res = await fetch(`/api/tarjetas-regalo?codigo=${encodeURIComponent(c)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) && data[0] ? (data[0] as TarjetaRegalo) : null;
  } catch {
    return null;
  }
}

/** Canje validado en servidor (saldo/estado). */
export async function canjearTarjeta(input: {
  codigo?: string;
  id?: string;
  monto: number;
}): Promise<TarjetaRegalo> {
  const res = await apiSend('/api/tarjetas-regalo', 'PATCH', {
    id: input.id,
    codigo: input.codigo,
    canjear: input.monto,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo canjear');
  }
  return (await res.json()) as TarjetaRegalo;
}
