export type LadoCuenta = 'cxc' | 'cxp';
export type Bolsillo = 'EFECTIVO' | 'YAPE' | 'PLIN' | 'BANCO';

export function tagCuenta(lado: LadoCuenta, id: string) {
  return `#${lado}:${id}`;
}

export function fechaCorta(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}
