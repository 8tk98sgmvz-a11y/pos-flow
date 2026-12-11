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
  const day = new Date().toISOString().slice(0, 10);
  return Boolean(ultimo && ultimo.diferencia !== 0 && String(ultimo.createdAt).slice(0, 10) === day);
}
