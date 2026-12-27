import type { MovimientoCaja } from '@/lib/caja';
import { cuentaBancoDeCanal, type CuentaBanco } from '@/lib/cuentas-banco';
import { leerPartes } from '@/lib/money';
import type { VentaFlujo } from '@/lib/flujo/tipos';

export function cajaDeCuenta(mov: MovimientoCaja, cuenta: CuentaBanco) {
  return cuentaBancoDeCanal(mov.canal) === cuenta;
}

export function ventaDeCuenta(venta: VentaFlujo, cuenta: CuentaBanco) {
  const partes = leerPartes(venta.partes, venta.canal, Number(venta.montoTotal || 0));
  return partes.some((parte) => cuentaBancoDeCanal(parte.canal) === cuenta);
}
