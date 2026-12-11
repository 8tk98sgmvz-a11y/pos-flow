import type { CanalGasto } from '@/lib/caja';

export type BolsilloOpt = {
  id: CanalGasto;
  label: string;
  /** Logo real (Yape/Plin oficiales; Efectivo = billete real; Banco = BCP) */
  img: string;
  anillo: string;
  fila: string;
};

export const BOLSILLOS_MOV: BolsilloOpt[] = [
  {
    id: 'EFECTIVO',
    label: 'Efectivo',
    img: '/bolsillos/efectivo.jpg',
    anillo: 'ring-1 ring-emerald-400/40 shadow-[0_2px_8px_rgba(16,185,129,0.25)]',
    fila: 'bolsillo-fila bolsillo-fila-efectivo',
  },
  {
    id: 'YAPE',
    label: 'Yape',
    img: '/bolsillos/yape.png',
    anillo: 'ring-1 ring-[#9117A0]/50 shadow-[0_2px_8px_rgba(145,23,160,0.35)]',
    fila: 'bolsillo-fila bolsillo-fila-yape',
  },
  {
    id: 'PLIN',
    label: 'Plin',
    img: '/bolsillos/plin.png',
    anillo: 'ring-1 ring-[#01E0CD]/50 shadow-[0_2px_8px_rgba(1,224,205,0.3)]',
    fila: 'bolsillo-fila bolsillo-fila-plin',
  },
  {
    id: 'BANCO',
    label: 'Banco',
    img: '/bolsillos/banco.png',
    anillo: 'ring-1 ring-blue-400/40 shadow-[0_2px_8px_rgba(37,99,235,0.3)] bg-white',
    fila: 'bolsillo-fila bolsillo-fila-banco',
  },
];

export function bolsilloDe(id: CanalGasto) {
  return BOLSILLOS_MOV.find((b) => b.id === id) || BOLSILLOS_MOV[0];
}

export function bolsilloOk(raw: CanalGasto): CanalGasto {
  return BOLSILLOS_MOV.some((b) => b.id === raw) ? raw : 'EFECTIVO';
}
