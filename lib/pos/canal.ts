export type CanalPago = 'EFECTIVO' | 'YAPE' | 'PLIN' | 'TARJETA';

export function toCanal(metodo: string): CanalPago {
  if (metodo === 'Yape') return 'YAPE';
  if (metodo === 'Plin') return 'PLIN';
  if (metodo === 'Tarjeta') return 'TARJETA';
  return 'EFECTIVO';
}

export function pideNombre(metodo: string) {
  return metodo === 'Yape' || metodo === 'Plin' || metodo === 'Tarjeta';
}
