import { money } from '@/lib/money';

const MAX_CENTAVOS = 99_999_999; // S/ 999,999.99

/** Solo dígitos → centavos enteros. */
export function digitosACentavos(raw: string) {
  const digitos = String(raw || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digitos) return 0;
  const n = Number(digitos);
  if (Number.isNaN(n)) return 0;
  return Math.min(n, MAX_CENTAVOS);
}

export function centavosATexto(centavos: number) {
  return (Math.max(0, Math.floor(Number(centavos) || 0)) / 100).toFixed(2);
}

export function textoACentavos(raw: string) {
  const limpio = String(raw || '').replace(/[^\d.]/g, '');
  if (!limpio) return 0;
  const n = Number(limpio);
  if (Number.isNaN(n)) return 0;
  return Math.min(Math.round(money(n) * 100), MAX_CENTAVOS);
}

export function parseMontoInput(raw: string) {
  return money(textoACentavos(raw) / 100);
}

export function fmtSoles(n: number) {
  return `S/ ${money(Number(n || 0)).toFixed(2)}`;
}

export function fmtDecimales(n: number) {
  return money(Number(n || 0)).toFixed(2);
}
