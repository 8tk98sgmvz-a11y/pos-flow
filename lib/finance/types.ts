export type Bolsillo = 'efectivo' | 'billetera' | 'banco';

export type MovimientoLedger = {
  bolsillo: Bolsillo;
  /** Positivo = entrada cobrada. Negativo = gasto o retiro. */
  monto: number;
  /** Fiado: no suma a efectivo real. */
  esFiado?: boolean;
};

export type SaldoCuenta = {
  bolsillo: Bolsillo;
  saldoInicial: number;
  /** Lo contado / banco hoy. */
  saldoReal: number;
};

export type CuadreBolsillo = {
  bolsillo: Bolsillo;
  saldoInicial: number;
  entradas: number;
  salidas: number;
  saldoEsperado: number;
  saldoReal: number;
  diferencia: number;
  fiados: number;
};
