import { abonarCuenta } from '@/lib/cuentas/abonar';
import type { CuentaPorPagar } from '@/lib/cxp';
import { fmtCxp } from './formato';

export async function pagarCuenta(r: CuentaPorPagar, bolsillo: 'EFECTIVO' | 'YAPE' | 'BANCO' = 'EFECTIVO') {
  if (r.estado === 'PAGADA') return false;
  const ok = window.confirm(`¿Liquidar a ${r.proveedor} S/ ${fmtCxp(Number(r.monto))}? Sale de caja.`);
  if (!ok) return false;
  return abonarCuenta({
    lado: 'cxp',
    id: r.id,
    nombre: r.proveedor,
    montoOriginal: Number(r.monto),
    monto: 0,
    bolsillo,
    liquidar: true,
  });
}
