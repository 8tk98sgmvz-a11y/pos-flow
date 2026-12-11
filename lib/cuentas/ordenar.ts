type ConFecha = { createdAt: string; fechaVencimiento?: string };

/** Más antiguas / próximas a vencer primero. */
export function ordenarCuentas<T extends ConFecha>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => {
    const fa = a.fechaVencimiento || a.createdAt || '';
    const fb = b.fechaVencimiento || b.createdAt || '';
    return String(fa).localeCompare(String(fb));
  });
}
