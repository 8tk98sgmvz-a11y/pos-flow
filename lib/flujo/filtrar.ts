import { diaNegocio } from '@/lib/money';
import type { FiltroFlujo, VentaFlujo } from './tipos';

export function diaAtras(dias: number) {
  const hoy = diaNegocio();
  const [y, m, d] = hoy.split('-').map(Number);
  return diaNegocio(new Date(Date.UTC(y, m - 1, d - dias, 17)));
}

export function filtrarPorFecha<T extends { createdAt?: string }>(
  filas: T[],
  filtro: FiltroFlujo,
  desde: string,
  hasta: string
) {
  const hoy = diaNegocio();
  const ayer = diaAtras(1);
  const mes = hoy.slice(0, 7);
  return filas.filter((v) => {
    if (filtro === 'todo') return true;
    const dia = diaNegocio(v.createdAt);
    if (!dia) return false;
    if (filtro === 'hoy') return dia === hoy;
    if (filtro === 'ayer') return dia === ayer;
    if (filtro === 'mes') return dia.slice(0, 7) === mes;
    if (filtro === 'rango') {
      const inicio = desde || diaNegocio();
      const fin = hasta || desde || diaNegocio();
      const a = inicio <= fin ? inicio : fin;
      const b = inicio <= fin ? fin : inicio;
      return dia >= a && dia <= b;
    }
    return true;
  });
}

export function rangoConsulta(desde: string, hasta: string) {
  if (!desde && !hasta) return null;
  const inicio = desde && hasta && desde > hasta ? hasta : desde || hasta;
  const fin = desde && hasta && desde > hasta ? desde : hasta || desde;
  return { desde: inicio, hasta: fin };
}

export function filtrarVentas(
  ventas: VentaFlujo[],
  filtro: FiltroFlujo,
  desde: string,
  hasta: string
) {
  return filtrarPorFecha(ventas, filtro, desde, hasta);
}
