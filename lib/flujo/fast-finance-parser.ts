import type { CuentaBanco } from '@/lib/cuentas-banco';
import { interpretarMovimientoVoz } from '@/lib/flujo/interpretar-voz';
import type { TipoMovUi } from '@/lib/flujo/naturaleza';

export type RiskFlag =
  | 'falta_monto'
  | 'falta_tipo'
  | 'falta_cuenta'
  | 'fiado'
  | 'ambiguedad_tipo'
  | 'ambiguedad_cuenta'
  | 'ambiguedad_monto';

export type FastFinanceParse = {
  texto: string;
  tipo: TipoMovUi | '';
  monto: number | null;
  cuenta: CuentaBanco | '';
  nota: string;
  confidence: number;
  risk_flags: RiskFlag[];
  fiado: boolean;
};

export const RISK_CRITICOS: ReadonlySet<RiskFlag> = new Set([
  'falta_monto',
  'falta_tipo',
  'falta_cuenta',
  'fiado',
  'ambiguedad_tipo',
  'ambiguedad_cuenta',
  'ambiguedad_monto',
]);

const TIPOS: { id: TipoMovUi; palabras: string[] }[] = [
  { id: 'retiro', palabras: ['retiro', 'retiros', 'retire', 'retirar', 'retira', 'retirada'] },
  {
    id: 'entrada',
    palabras: ['entrada', 'entradas', 'ingreso', 'ingresos', 'aporte', 'aportes', 'entra', 'ingresa', 'ingresar', 'recibi', 'cobre'],
  },
  {
    id: 'salida',
    palabras: ['salida', 'salidas', 'gasto', 'gastos', 'gaste', 'pague', 'pago', 'saque', 'sacar', 'compre', 'compra'],
  },
];

const CUENTAS: { id: CuentaBanco; palabras: string[] }[] = [
  { id: 'EFECTIVO', palabras: ['efectivo', 'caja', 'cash', 'cajon'] },
  { id: 'BCP', palabras: ['bcp', 'banco de credito', 'yape'] },
  { id: 'BBVA', palabras: ['bbva', 'continental', 'plin'] },
  { id: 'INTERBANK', palabras: ['interbank', 'inter bank', 'ibk', 'transferencia'] },
];

const FIADO = ['fiado', 'fiados', 'fiao', 'fiar', 'al fiado', 'a credito', 'al credito', 'por cobrar', 'me debe'];

function normalizar(texto: string) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/s\/\s*/g, ' ')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function aparece(texto: string, palabra: string) {
  const re = new RegExp(`(?:^|\\s)${palabra.replace(/\s+/g, '\\s+')}(?:\\s|$)`);
  return re.test(` ${texto} `);
}

function hallados<T extends string>(texto: string, grupos: { id: T; palabras: string[] }[]) {
  const ids: T[] = [];
  for (const grupo of grupos) {
    if (grupo.palabras.some((palabra) => aparece(texto, palabra))) ids.push(grupo.id);
  }
  return ids;
}

function montosDigitales(texto: string) {
  return [...texto.matchAll(/\b(\d+)(?:[.,](\d{1,2}))?\b/g)].map((m) => m[0]);
}

function redondear(n: number) {
  return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
}

/** Fast-path local: tipo, monto, cuenta, confianza y banderas de riesgo. */
export function fastFinanceParser(texto: string): FastFinanceParse {
  const limpio = normalizar(texto);
  const base = interpretarMovimientoVoz(texto);
  const tipos = hallados(limpio, TIPOS);
  const cuentas = hallados(limpio, CUENTAS);
  const fiado = FIADO.some((palabra) => aparece(limpio, palabra));
  const digitales = montosDigitales(limpio);
  const flags: RiskFlag[] = [];

  if (fiado) flags.push('fiado');
  if (base.monto == null) flags.push('falta_monto');
  if (digitales.length > 1) flags.push('ambiguedad_monto');
  if (tipos.length > 1) flags.push('ambiguedad_tipo');
  else if (!base.tipo) flags.push('falta_tipo');
  if (cuentas.length > 1) flags.push('ambiguedad_cuenta');
  else if (!base.cuenta) flags.push('falta_cuenta');

  let confidence = 0;
  if (base.monto != null) confidence += 0.4;
  if (base.tipo && tipos.length === 1) confidence += 0.3;
  if (base.cuenta && cuentas.length === 1) confidence += 0.25;
  if (base.monto != null && base.tipo && base.cuenta) confidence += 0.05;
  if (fiado) confidence = Math.min(confidence, 0.4);
  if (tipos.length > 1 || cuentas.length > 1 || digitales.length > 1) confidence -= 0.25;
  if (base.monto == null) confidence = Math.min(confidence, 0.35);

  return {
    texto: base.texto,
    tipo: tipos.length === 1 ? tipos[0] : tipos.length > 1 ? '' : base.tipo,
    monto: digitales.length > 1 ? null : base.monto,
    cuenta: cuentas.length === 1 ? cuentas[0] : cuentas.length > 1 ? '' : base.cuenta,
    nota: base.nota,
    confidence: redondear(confidence),
    risk_flags: flags,
    fiado,
  };
}

export function puedeAutoAsentar(parse: FastFinanceParse) {
  return parse.confidence >= 0.85 && !parse.risk_flags.some((flag) => RISK_CRITICOS.has(flag));
}

export function completarParse(
  parse: FastFinanceParse,
  extra: Partial<Pick<FastFinanceParse, 'tipo' | 'cuenta' | 'fiado'>>
): FastFinanceParse {
  const tipo = extra.tipo ?? parse.tipo;
  const cuenta = extra.cuenta ?? parse.cuenta;
  const fiado = extra.fiado ?? parse.fiado;
  const flags: RiskFlag[] = [];
  if (fiado) flags.push('fiado');
  if (parse.monto == null) flags.push('falta_monto');
  if (!tipo) flags.push('falta_tipo');
  if (!cuenta) flags.push('falta_cuenta');

  let confidence = 0;
  if (parse.monto != null) confidence += 0.4;
  if (tipo) confidence += 0.3;
  if (cuenta) confidence += 0.25;
  if (parse.monto != null && tipo && cuenta) confidence += 0.05;
  if (fiado) confidence = Math.min(confidence, 0.4);
  if (parse.monto == null) confidence = Math.min(confidence, 0.35);

  return {
    ...parse,
    tipo,
    cuenta,
    fiado,
    confidence: redondear(confidence),
    risk_flags: flags,
  };
}
