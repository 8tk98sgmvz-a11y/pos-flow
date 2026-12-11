import { money } from '@/lib/money';
import type { CuadreBolsillo, MovimientoLedger, SaldoCuenta } from './types';

/**
 * saldoEsperado = saldoInicial + entradasReales - salidasReales.
 * Los fiados no entran a caja. diferencia = saldoReal - saldoEsperado.
 */
export function reconcileLedger(
  saldos: readonly SaldoCuenta[],
  movs: readonly MovimientoLedger[]
): CuadreBolsillo[] {
  return saldos.map((s) => {
    let entradas = 0;
    let salidas = 0;
    let fiados = 0;
    for (const m of movs) {
      if (m.bolsillo !== s.bolsillo) continue;
      const monto = money(m.monto);
      if (m.esFiado) {
        fiados = money(fiados + Math.abs(monto));
        continue;
      }
      if (monto >= 0) entradas = money(entradas + monto);
      else salidas = money(salidas + Math.abs(monto));
    }
    const saldoEsperado = money(s.saldoInicial + entradas - salidas);
    return {
      bolsillo: s.bolsillo,
      saldoInicial: money(s.saldoInicial),
      entradas,
      salidas,
      saldoEsperado,
      saldoReal: money(s.saldoReal),
      diferencia: money(s.saldoReal - saldoEsperado),
      fiados,
    };
  });
}
