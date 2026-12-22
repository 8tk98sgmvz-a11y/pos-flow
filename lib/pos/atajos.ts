export function metodoPorTecla(key: string) {
  if (key === 'F2') return 'Efectivo';
  if (key === 'F3') return 'Yape';
  if (key === 'F4') return 'Plin';
  if (key === 'F5') return 'Tarjeta';
  if (key === 'F6') return 'Transferencia';
  return null;
}

export function teclaEnCampo(target: EventTarget | null) {
  const tag = (target as HTMLElement | null)?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}
