export type BusquedaHit = {
  tipo: 'producto' | 'imei' | 'fiado' | 'pedido' | 'menu';
  label: string;
  href: string;
  meta?: string;
  grupo?: string;
};

export async function buscarGlobal(q: string): Promise<BusquedaHit[]> {
  const s = String(q || '').trim();
  if (!s) return [];
  try {
    const res = await fetch(`/api/buscar?q=${encodeURIComponent(s)}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as BusquedaHit[]) : [];
  } catch {
    return [];
  }
}
