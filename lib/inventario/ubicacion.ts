export type UbicacionActiva = 'Tienda' | 'Almacén';

export function normalizarUbicacion(raw: unknown): UbicacionActiva {
  return String(raw || '')
    .toLowerCase()
    .includes('almac')
    ? 'Almacén'
    : 'Tienda';
}
