export type CanalPago = 'EFECTIVO' | 'YAPE' | 'PLIN' | 'TARJETA' | 'TRANSFERENCIA' | 'CCI';

export function toCanal(metodo: string): CanalPago {
  if (metodo === 'Yape') return 'YAPE';
  if (metodo === 'Plin') return 'PLIN';
  if (metodo === 'Tarjeta') return 'TARJETA';
  if (metodo === 'Transferencia') return 'TRANSFERENCIA';
  if (metodo === 'CCI') return 'CCI';
  return 'EFECTIVO';
}

export function pideNombre(metodo: string) {
  return metodo === 'Yape' || metodo === 'Plin' || metodo === 'Tarjeta' || metodo === 'Transferencia' || metodo === 'CCI';
}
