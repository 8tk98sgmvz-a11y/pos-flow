import { apiSend } from '@/lib/live';

export type Etiqueta = {
  id: string;
  createdAt: string;
  nombre: string;
  usos: number;
};

export type OrdenEtiquetas = 'frecuentes' | 'alfa';

async function apiList(): Promise<Etiqueta[]> {
  try {
    const res = await fetch('/api/etiquetas', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function listarEtiquetas(orden: OrdenEtiquetas = 'frecuentes'): Promise<Etiqueta[]> {
  const rows = await apiList();
  if (orden === 'alfa') {
    return [...rows].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }
  return [...rows].sort((a, b) => {
    const u = Number(b.usos || 0) - Number(a.usos || 0);
    if (u !== 0) return u;
    return a.nombre.localeCompare(b.nombre, 'es');
  });
}

export async function crearEtiqueta(nombre: string): Promise<Etiqueta | null> {
  const n = String(nombre || '').trim();
  if (!n) return null;
  const res = await apiSend('/api/etiquetas', 'POST', { nombre: n });
  if (!res.ok) return null;
  return (await res.json()) as Etiqueta;
}

export async function usarEtiquetas(nombres: string[]) {
  const list = nombres.map((n) => String(n || '').trim()).filter(Boolean);
  if (!list.length) return;
  await apiSend('/api/etiquetas', 'PATCH', { nombres: list });
}
