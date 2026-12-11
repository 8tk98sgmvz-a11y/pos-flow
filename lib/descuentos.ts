import { apiSend } from '@/lib/live';

export type Descuento = {
  id: string;
  createdAt: string;
  nombre: string;
  tipo: 'PCT' | 'FIJO' | string;
  valor: number;
  activo: number | boolean;
  nota: string;
};

export async function listarDescuentos(): Promise<Descuento[]> {
  try {
    const res = await fetch('/api/descuentos', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function crearDescuento(input: {
  nombre: string;
  tipo: 'PCT' | 'FIJO';
  valor: number;
  nota?: string;
}): Promise<Descuento> {
  const res = await apiSend('/api/descuentos', 'POST', input);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo crear');
  }
  return (await res.json()) as Descuento;
}

export async function toggleDescuento(id: string, activo: boolean): Promise<Descuento> {
  const res = await apiSend('/api/descuentos', 'PATCH', { id, activo });
  if (!res.ok) throw new Error('No se pudo actualizar');
  return (await res.json()) as Descuento;
}
