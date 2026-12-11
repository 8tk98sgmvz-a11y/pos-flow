import { money } from '@/lib/money';

export type MargenInput = {
  ingresoCobrado: number;
  /** null/undefined = costo desconocido; no inventamos margen %. */
  costoReal: number | null | undefined;
  comisionPasarela?: number;
};

export type MargenResult =
  | { costoPendiente: false; margenNeto: number }
  | { costoPendiente: true; margenNeto: null };

/** margenNeto = ingresoCobrado - costoReal - comisionPasarela */
export function computeRealMargin(input: MargenInput): MargenResult {
  if (input.costoReal == null || !Number.isFinite(Number(input.costoReal))) {
    return { costoPendiente: true, margenNeto: null };
  }
  const comision = money(input.comisionPasarela || 0);
  return {
    costoPendiente: false,
    margenNeto: money(Number(input.ingresoCobrado) - Number(input.costoReal) - comision),
  };
}
