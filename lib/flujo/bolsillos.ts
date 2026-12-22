import type { CanalGasto } from '@/lib/caja';
import { CUENTAS_BANCO, cuentaBancoDe, esCuentaBanco } from '@/lib/cuentas-banco';

export type BolsilloOpt = {
  id: CanalGasto;
  label: string;
  img?: string;
  iniciales: string;
  color: string;
  anillo: string;
  fila: string;
};

export const BOLSILLOS_MOV: BolsilloOpt[] = CUENTAS_BANCO.map((cuenta) => ({
  id: cuenta.id,
  label: cuenta.label,
  img: cuenta.img,
  iniciales: cuenta.iniciales,
  color: cuenta.color,
  anillo: 'ring-1 ring-black/10',
  fila:
    cuenta.id === 'EFECTIVO'
      ? 'bolsillo-fila bolsillo-fila-efectivo'
      : cuenta.id === 'INTERBANK'
        ? 'bolsillo-fila bolsillo-fila-interbank'
        : 'bolsillo-fila bolsillo-fila-banco',
}));

export function bolsilloDe(id: CanalGasto) {
  return BOLSILLOS_MOV.find((b) => b.id === id) || BOLSILLOS_MOV[0];
}

export function bolsilloOk(raw: CanalGasto): CanalGasto {
  return esCuentaBanco(raw) ? raw : cuentaBancoDe(raw).id;
}
