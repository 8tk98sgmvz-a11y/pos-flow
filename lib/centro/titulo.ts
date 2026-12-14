import type { Resumen } from '@/lib/resumen-client';

export function tituloCentro(data: Pick<Resumen, 'ventasHoy' | 'arqueoHoy' | 'cxcN'>) {
  if (data.ventasHoy > 0 && !data.arqueoHoy) return 'Contar caja';
  if (data.arqueoHoy && data.arqueoHoy.diferencia !== 0) return 'Caja no cuadra';
  if (data.cxcN > 0) return `${data.cxcN} fiados por cobrar`;
  return 'Inicio';
}

export const TITULO_APP = 'POS Flow';
