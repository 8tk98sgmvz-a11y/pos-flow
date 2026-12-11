import { toNum } from './numero';

export function recibidoDe(metodo: string, recibido: string, total: number) {
  return metodo === 'Efectivo' && !String(recibido).trim() ? total : toNum(recibido);
}

export function vueltoDe(rec: number, total: number) {
  return rec - total;
}

export function efectivoCorto(metodo: string, total: number, rec: number) {
  return metodo === 'Efectivo' && total > 0 && rec + 0.001 < total;
}
