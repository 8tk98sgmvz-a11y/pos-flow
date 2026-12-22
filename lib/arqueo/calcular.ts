import { diaNegocio } from '@/lib/money';

export type ArqueoCierre = {
  id: string;
  createdAt: string;
  declarado: number;
  sistema: number;
  diferencia: number;
};

export function leerContado(raw: string) {
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function declaradoArqueo(contado: number) {
  return Number(contado.toFixed(2));
}

export function diferenciaArqueo(contado: number, sistema: number) {
  return Number((contado - sistema).toFixed(2));
}

export function debeMostrarSistema(ultimo: ArqueoCierre | null) {
  const day = diaNegocio();
  return Boolean(ultimo && ultimo.diferencia !== 0 && diaNegocio(ultimo.createdAt) === day);
}
