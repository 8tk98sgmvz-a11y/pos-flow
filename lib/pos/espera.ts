import type { ItemCarrito } from './tipos';

const KEY = 'posflow_ventas_espera';

export type VentaEspera = {
  id: string;
  at: string;
  ubicacion: string;
  nota: string;
  items: ItemCarrito[];
};

export function leerEspera(): VentaEspera[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data.filter((row) => row && Array.isArray(row.items) && row.items.length);
  } catch {
    return [];
  }
}

export function guardarEspera(rows: VentaEspera[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows.slice(0, 20)));
  } catch {
    /* el navegador puede rechazar el almacenamiento */
  }
}
