/** Productos de demostración. No se ofrecen en el catálogo de un negocio real. */
export function esProductoDemo(nombre?: string) {
  const n = String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return /shampo|shampoo|cargador|\bmouse\b|\braton\b/.test(n);
}
