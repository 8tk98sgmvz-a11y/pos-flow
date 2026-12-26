import { resolverCuentaCanal, type CanalCuenta, type CuentaBanco } from '@/lib/cuentas-banco';

export type TipoVoz = 'entrada' | 'salida' | 'retiro';
export type CuentaVoz = CuentaBanco;
export type CanalVoz = CanalCuenta;

export type InitialValuesMovimiento = {
  monto: number | null;
  tipo: TipoVoz | '';
  cuenta: CuentaVoz | '';
  canal: CanalVoz | '';
  nota: string;
};

export type RespuestaVoz = {
  tipo: TipoVoz | '';
  monto: number | null;
  cuenta: CuentaVoz | '';
  canal: CanalVoz | '';
  nota: string;
  confianza: number;
};

export const CONFIANZA_ALTA = 0.85;

export function esTipoVoz(valor: unknown): valor is TipoVoz {
  return valor === 'entrada' || valor === 'salida' || valor === 'retiro';
}

export function esCuentaVoz(valor: unknown): valor is CuentaVoz {
  return valor === 'EFECTIVO' || valor === 'BCP' || valor === 'BBVA' || valor === 'INTERBANK';
}

export function initialValuesVacios(): InitialValuesMovimiento {
  return { monto: null, tipo: '', cuenta: '', canal: '', nota: '' };
}

function vinculoDe(cuentaRaw: unknown, canalRaw: unknown) {
  const cuentaTxt = String(cuentaRaw || '').toUpperCase();
  const canalTxt = String(canalRaw || '').toUpperCase();
  if (cuentaTxt === 'YAPE' || canalTxt === 'YAPE') return { cuenta: 'BCP' as const, canal: 'YAPE' as const };
  if (cuentaTxt === 'PLIN' || canalTxt === 'PLIN') return { cuenta: 'BBVA' as const, canal: 'PLIN' as const };
  const elegido = resolverCuentaCanal(canalTxt) || resolverCuentaCanal(cuentaTxt);
  if (!elegido) return { cuenta: '' as const, canal: '' as const };
  return { cuenta: elegido.accountId, canal: elegido.canal };
}

export function normalizarRespuestaVoz(raw: unknown): RespuestaVoz {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const tipo = esTipoVoz(data.tipo) ? data.tipo : '';
  const vinculo = vinculoDe(data.cuenta, data.canal);
  const montoNum = Number(data.monto);
  const monto = Number.isFinite(montoNum) && montoNum > 0 ? Math.round(montoNum * 100) / 100 : null;
  const confianzaNum = Number(data.confianza);
  const confianza = Number.isFinite(confianzaNum) ? Math.max(0, Math.min(1, confianzaNum)) : 0;
  return {
    tipo,
    monto,
    cuenta: vinculo.cuenta,
    canal: vinculo.canal,
    nota: String(data.nota || '').trim().slice(0, 180),
    confianza,
  };
}

export function initialValuesDe(respuesta: RespuestaVoz): InitialValuesMovimiento {
  return {
    monto: respuesta.monto,
    tipo: respuesta.tipo,
    cuenta: respuesta.cuenta,
    canal: respuesta.canal,
    nota: respuesta.nota,
  };
}
