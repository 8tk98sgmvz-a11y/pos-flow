import { leerPartes, money } from '@/lib/money';

export const CUENTAS_BANCO = [
  {
    id: 'EFECTIVO',
    label: 'Efectivo',
    iniciales: 'EF',
    color: '#008060',
    fondo: 'rgba(0, 128, 96, 0.08)',
    img: '/bolsillos/efectivo.jpg',
  },
  {
    id: 'BCP',
    label: 'BCP',
    iniciales: 'BCP',
    color: '#004192',
    fondo: 'rgba(0, 65, 146, 0.08)',
    img: '/bolsillos/bcp.svg',
  },
  {
    id: 'BBVA',
    label: 'BBVA',
    iniciales: 'BBVA',
    color: '#001391',
    fondo: 'rgba(0, 19, 145, 0.08)',
    img: '/bolsillos/bbva.svg',
  },
  {
    id: 'INTERBANK',
    label: 'Interbank',
    iniciales: 'IBK',
    color: '#00A24F',
    fondo: 'rgba(0, 162, 79, 0.08)',
    img: '/bolsillos/interbank.svg',
  },
] as const;

export type CuentaBanco = (typeof CUENTAS_BANCO)[number]['id'];

/** Canal de cobro/pago. Yape y Plin no son cuentas líquidas: viven dentro de BCP y BBVA. */
export type CanalCuenta = CuentaBanco | 'YAPE' | 'PLIN';

export type SeleccionCuenta = {
  accountId: CuentaBanco;
  canal: CanalCuenta;
};

export type SaldosCuentas = Record<CuentaBanco, number>;

export function esCuentaBanco(canal?: string): canal is CuentaBanco {
  const c = String(canal || '').toUpperCase();
  return c === 'EFECTIVO' || c === 'BCP' || c === 'BBVA' || c === 'INTERBANK';
}

/** Yape → BCP, Plin → BBVA, Transferencia/CCI → Interbank, Efectivo → Efectivo. */
export function cuentaBancoDeCanal(canal?: string): CuentaBanco | null {
  const c = String(canal || 'EFECTIVO').toUpperCase();
  if (c === 'EFECTIVO') return 'EFECTIVO';
  if (c === 'YAPE' || c === 'BCP') return 'BCP';
  if (c === 'PLIN' || c === 'BBVA') return 'BBVA';
  if (c === 'TRANSFERENCIA' || c === 'CCI' || c === 'BANCO' || c === 'INTERBANK') return 'INTERBANK';
  return null;
}

export function esCanalCuenta(valor?: string): valor is CanalCuenta {
  const c = String(valor || '').toUpperCase();
  return c === 'EFECTIVO' || c === 'BCP' || c === 'BBVA' || c === 'INTERBANK' || c === 'YAPE' || c === 'PLIN';
}

/** Resuelve la cuenta líquida y conserva el canal (YAPE/PLIN) como metadata. */
export function resolverCuentaCanal(raw?: string): SeleccionCuenta | null {
  const c = String(raw || '').toUpperCase();
  if (c === 'YAPE') return { accountId: 'BCP', canal: 'YAPE' };
  if (c === 'PLIN') return { accountId: 'BBVA', canal: 'PLIN' };
  const accountId = cuentaBancoDeCanal(c);
  if (!accountId) return null;
  return { accountId, canal: accountId };
}


export function cuentaBancoDe(canal?: string) {
  const id = cuentaBancoDeCanal(canal) || 'EFECTIVO';
  return CUENTAS_BANCO.find((cuenta) => cuenta.id === id) || CUENTAS_BANCO[0];
}

export function saldosCuentasVacios(): SaldosCuentas {
  return { EFECTIVO: 0, BCP: 0, BBVA: 0, INTERBANK: 0 };
}

/** Saldo real: ventas e ingresos de la cuenta, menos salidas y retiros. */
export function saldosDesdeMovimientos(
  ventas: { canal?: string; montoTotal?: number; estado?: string; partes?: unknown }[],
  caja: { canal?: string; monto?: number; tipo?: string }[]
): SaldosCuentas {
  const saldos = saldosCuentasVacios();
  for (const venta of ventas) {
    const estado = String(venta.estado || '').toUpperCase();
    if (estado === 'ANULADA' || estado === 'ESPERA_PAGO' || estado === 'CAMBIO') continue;
    if (String(venta.canal || '').toUpperCase() === 'FIADO') continue;
    for (const parte of leerPartes(venta.partes, venta.canal, Number(venta.montoTotal || 0))) {
      const cuenta = cuentaBancoDeCanal(parte.canal);
      if (!cuenta) continue;
      saldos[cuenta] = money(saldos[cuenta] + parte.monto);
    }
  }
  for (const mov of caja) {
    const cuenta = cuentaBancoDeCanal(mov.canal);
    if (!cuenta) continue;
    const monto = money(Number(mov.monto || 0));
    saldos[cuenta] = money(saldos[cuenta] + (mov.tipo === 'gasto' ? -monto : monto));
  }
  return saldos;
}
