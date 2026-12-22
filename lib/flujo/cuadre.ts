export type EstadoCuadre = 'CUADRADO' | 'REVISAR';
export type EstadoConciliacion = 'RECONCILED' | 'UNRECONCILED';
export type CuentaCuadreId = 'EFECTIVO' | 'BCP' | 'BBVA' | 'INTERBANK' | 'POR_LIQUIDAR';

export type CuadreCuenta = {
  ledger: number;
  operativo: number;
  cuadre: EstadoCuadre;
  conciliacion: EstadoConciliacion;
};

export type CuadreCuentas = Record<CuentaCuadreId, CuadreCuenta>;
