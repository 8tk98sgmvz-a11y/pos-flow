import type { CuentaPorCobrar } from '@/lib/cxc';
import { fmtFiado } from './formato';

export function textoFiado(r: CuentaPorCobrar) {
  return `Hola ${r.cliente}, te escribo de la tienda. Tienes S/ ${fmtFiado(Number(r.monto))} pendiente (${r.descripcion}). ¿Me confirmas el Yape?`;
}

export function telefonoWhatsApp(raw: string) {
  const tel = raw.replace(/\D/g, '');
  if (tel.length === 9) return `51${tel}`;
  return tel;
}
