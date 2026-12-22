import { money } from '@/lib/money';
import { toCanal } from './canal';

export type FilaDivision = { metodo: string; monto: string };

const METODOS = ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'] as const;

export function metodosDivision() {
  return METODOS;
}

export type Division = {
  partes: { canal: string; monto: number }[];
  resto: number;
  efectivo: number;
  tarjeta: number;
  error: string;
};

export function calcularDivision(input: {
  activo: boolean;
  filas: FilaDivision[];
  cierre: string;
  total: number;
  tarjetaConLink: boolean;
}): Division {
  if (!input.activo) {
    return { partes: [], resto: 0, efectivo: 0, tarjeta: 0, error: '' };
  }
  const asignado = money(input.filas.reduce((acc, fila) => acc + numero(fila.monto), 0));
  const resto = money(input.total - asignado);
  const partes: { canal: string; monto: number }[] = [];
  for (const fila of input.filas) {
    const monto = money(numero(fila.monto));
    if (monto > 0) partes.push({ canal: toCanal(fila.metodo), monto });
  }
  if (resto > 0.009) partes.push({ canal: toCanal(input.cierre), monto: resto });
  const unidas = unir(partes);
  const efectivo = money(unidas.filter((p) => p.canal === 'EFECTIVO').reduce((acc, p) => acc + p.monto, 0));
  const tarjeta = money(unidas.filter((p) => p.canal === 'TARJETA').reduce((acc, p) => acc + p.monto, 0));
  let error = '';
  if (resto < -0.009) error = 'La suma pasa el total';
  else if (unidas.length < 2) error = 'Asigna dos métodos';
  else if (Math.abs(money(unidas.reduce((acc, p) => acc + p.monto, 0)) - money(input.total)) > 0.02) error = 'El pago no cuadra';
  else if (tarjeta > 0 && input.tarjetaConLink) error = 'La tarjeta con link va en un solo pago';
  return { partes: unidas, resto: Math.max(0, resto), efectivo, tarjeta, error };
}

function unir(partes: { canal: string; monto: number }[]) {
  const mapa = new Map<string, number>();
  for (const parte of partes) mapa.set(parte.canal, money((mapa.get(parte.canal) || 0) + parte.monto));
  return [...mapa.entries()].map(([canal, monto]) => ({ canal, monto }));
}

function numero(valor: string) {
  const n = Number(String(valor || '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function textoPartes(partes: { canal: string; monto: number }[]) {
  return partes.map((p) => `${etiqueta(p.canal)} S/ ${p.monto.toFixed(2)}`).join(' · ');
}

export function etiqueta(canal: string) {
  if (canal === 'EFECTIVO') return 'Efectivo';
  if (canal === 'YAPE') return 'Yape';
  if (canal === 'PLIN') return 'Plin';
  if (canal === 'TARJETA') return 'Tarjeta';
  if (canal === 'TRANSFERENCIA') return 'Transferencia';
  if (canal === 'CCI') return 'CCI';
  if (canal === 'MIXTO') return 'Dividido';
  if (canal === 'DEVOLUCION') return 'Devolución';
  return canal;
}
