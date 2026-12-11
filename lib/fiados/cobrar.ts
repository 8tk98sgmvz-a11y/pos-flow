import { abonarCuenta } from '@/lib/cuentas/abonar';
import type { CuentaPorCobrar } from '@/lib/cxc';
import { fmtFiado } from './formato';

export async function cobrarFiado(r: CuentaPorCobrar, bolsillo: 'EFECTIVO' | 'YAPE' | 'BANCO' = 'EFECTIVO') {
  if (r.estado === 'PAGADA') return false;
  const ok = window.confirm(`¿Liquidar a ${r.cliente} por S/ ${fmtFiado(Number(r.monto))}?`);
  if (!ok) return false;
  return abonarCuenta({
    lado: 'cxc',
    id: r.id,
    nombre: r.cliente,
    montoOriginal: Number(r.monto),
    monto: 0,
    bolsillo,
    liquidar: true,
  });
}
