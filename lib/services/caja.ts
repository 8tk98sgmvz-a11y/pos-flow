import { registrarMovimiento } from '@/lib/flujo/movimiento';
import type { CanalGasto } from '@/lib/caja';
import type { Naturaleza } from '@/lib/flujo/naturaleza';

/** Único punto cliente para movimientos de Flujo de Caja (+ entradas/salidas). */
export async function registrarMovimientoCaja(input: {
  naturaleza: Naturaleza;
  monto: number;
  bolsillo: CanalGasto;
  nota?: string;
}) {
  return registrarMovimiento(input);
}
