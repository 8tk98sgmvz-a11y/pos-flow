import type { CuentaBanco } from '@/lib/cuentas-banco';
import { interpretarMovimientoVoz } from '@/lib/flujo/interpretar-voz';
import type { TipoMovUi } from '@/lib/flujo/naturaleza';
import { esFraseTransferencia, textoParaIntencion } from '@/lib/flujo/transcripcion';

export type AmbitoVoz = 'PERSONAL' | 'NEGOCIO';
export type ScopeTransfer = 'PUENTE' | 'NEGOCIO' | 'PERSONAL';
export type CuentaTransfer = CuentaBanco | 'POR_LIQUIDAR';
export type IntentVoz = 'TRANSFER' | 'MOVIMIENTO';

export type RiskFlag =
  | 'falta_monto'
  | 'falta_tipo'
  | 'falta_cuenta'
  | 'fiado'
  | 'ambiguedad_tipo'
  | 'ambiguedad_cuenta'
  | 'ambiguedad_monto'
  | 'monto_alto';

export type MissingField = 'amount' | 'type' | 'account' | 'from' | 'to';

export type FastFinanceParse = {
  texto: string;
  raw_transcript: string;
  intent: IntentVoz;
  tipo: TipoMovUi | '';
  monto: number | null;
  montoCents: number | null;
  amount: number | null;
  cuenta: CuentaBanco | '';
  fromAccountId: CuentaTransfer | '';
  toAccountId: CuentaTransfer | '';
  concepto: string;
  nota: string;
  ambito: AmbitoVoz;
  scope: ScopeTransfer;
  feeAmount: number | null;
  feeCents: number | null;
  confidence: number;
  risk_flags: RiskFlag[];
  missing_fields: MissingField[];
  candidatosMonto: number[];
  fiado: boolean;
  cantidad: number | null;
};

export const MONTO_ALTO_CENTS = 50_000;

export const RISK_CRITICOS: ReadonlySet<RiskFlag> = new Set([
  'falta_monto',
  'falta_tipo',
  'falta_cuenta',
  'fiado',
  'ambiguedad_tipo',
  'ambiguedad_cuenta',
  'ambiguedad_monto',
  'monto_alto',
]);

export const MONTOS_RAPIDOS = [1, 2, 2.5, 5, 10, 20];

const TIPOS: { id: TipoMovUi; palabras: string[] }[] = [
  { id: 'retiro', palabras: ['retiro', 'retiros', 'retire', 'retirar', 'retira', 'retirada'] },
  {
    id: 'entrada',
    palabras: [
      'entrada',
      'entradas',
      'ingreso',
      'ingresos',
      'aporte',
      'aportes',
      'entra',
      'ingresa',
      'ingresar',
      'recibi',
      'cobre',
      'cobro',
      'cobrar',
      'venta',
      'vendi',
      'vendio',
    ],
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

const CUENTAS_TRANSFER: { id: CuentaTransfer; palabras: string[] }[] = [
  ...CUENTAS,
  { id: 'POR_LIQUIDAR', palabras: ['por liquidar', 'pasarela', 'liquidar'] },
];

export const CUENTAS_TRANSFER_CHIP: { id: CuentaTransfer; label: string }[] = [
  { id: 'EFECTIVO', label: 'Efectivo' },
  { id: 'BCP', label: 'BCP' },
  { id: 'BBVA', label: 'BBVA' },
  { id: 'INTERBANK', label: 'Interbank' },
  { id: 'POR_LIQUIDAR', label: 'Por liquidar' },
];

const FIADO = ['fiado', 'fiados', 'fiao', 'fiar', 'al fiado', 'a credito', 'al credito', 'por cobrar', 'me debe'];
const PERSONAL = ['agua', 'menu', 'pasaje', 'pasajes'];
const NEGOCIO = ['tienda', 'negocio', 'cliente'];
const RELLENO_INICIAL = ['por favor', 'registra', 'registrar', 'anota', 'anotar', 'poner', 'pon', 'haz', 'hacer', 'de'];
const MENORES = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'en', 'por', 'para', 'a', 'al', 'con']);
const RELLENO_CONCEPTO = new Set([
  ...MENORES,
  'un',
  'una',
  'sol',
  'soles',
  'movimiento',
  'tienda',
  'negocio',
  'cliente',
  'personal',
]);

const NUMEROS: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiuno: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  trescientos: 300,
  cuatrocientos: 400,
  quinientos: 500,
  seiscientos: 600,
  setecientos: 700,
  ochocientos: 800,
  novecientos: 900,
  mil: 1000,
};

function normalizar(texto: string) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/s\s*\/\s*/g, ' s/ ')
    .replace(/[^a-z0-9.,\s/]/g, ' ')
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

function redondearConfianza(n: number) {
  return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
}

export function desdeCents(cents: number) {
  return cents / 100;
}

export function centsDeMonto(monto: number) {
  return Math.round(monto * 100);
}

function centsDePartes(entero: number, frac: string) {
  const padded = String(frac || '').padEnd(2, '0').slice(0, 2);
  return entero * 100 + Number(padded);
}

/** Decimales primero: 2.50, 2,50, s/ 2.50. No recorta a entero. */
export function extraerDecimales(texto: string) {
  const out: { cents: number; token: string; index: number }[] = [];
  const re = /(?:s\s*\/\s*)?(\d{1,7})\s*([.,])\s*(\d{1,2})(?!\d)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(texto))) {
    const cents = centsDePartes(Number(match[1]), match[3]);
    if (cents > 0) out.push({ cents, token: match[0], index: match.index });
  }
  return out;
}

function quitarRellenoInicial(texto: string) {
  let resto = texto;
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (const palabra of RELLENO_INICIAL) {
      if (palabra === 'de' && /^(bcp|bbva|interbank|efectivo|caja|yape|plin|por liquidar)\b/.test(resto.replace(/^de\s+/, ''))) {
        continue;
      }
      const re = new RegExp(`^${palabra.replace(/\s+/g, '\\s+')}(?:\\s+|$)`);
      if (!re.test(resto)) continue;
      resto = resto.replace(re, '').trim();
      cambio = true;
      break;
    }
  }
  return resto;
}

function leerEnteroPalabras(tokens: string[], desde: number) {
  let i = desde;
  let total = 0;
  let actual = 0;
  let uso = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === 'y' && uso > 0) {
      i += 1;
      continue;
    }
    const valor = NUMEROS[token];
    if (valor == null) break;
    if (valor === 1000) {
      actual = (actual || 1) * 1000;
      total += actual;
      actual = 0;
    } else {
      actual += valor;
    }
    uso += 1;
    i += 1;
  }
  if (!uso) return null;
  return { valor: total + actual, usados: i - desde };
}

function extraerHablados(texto: string) {
  const tokens = texto.split(' ').filter(Boolean);
  const decimales: { cents: number; token: string }[] = [];
  const enteros: { cents: number; token: string }[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const atomo = NUMEROS[tokens[i]];
    if (atomo == null || tokens[i] === 'mil' || atomo <= 0) continue;
    const next = tokens[i + 1];
    const after = tokens[i + 2];
    const miles = next === 'mil';
    if (!miles && atomo < 100 && (next === 'con' || next === 'punto' || next === 'coma') && after) {
      const frac = NUMEROS[after] ?? Number(after);
      if (Number.isFinite(frac) && frac >= 0 && frac < 100) {
        decimales.push({ cents: atomo * 100 + Math.round(frac), token: tokens.slice(i, i + 3).join(' ') });
        i += 2;
        continue;
      }
    }
    const fracSuelta = next ? NUMEROS[next] : undefined;
    if (!miles && atomo < 100 && fracSuelta != null && fracSuelta >= 10 && fracSuelta < 100) {
      decimales.push({ cents: atomo * 100 + fracSuelta, token: tokens.slice(i, i + 2).join(' ') });
      i += 1;
      continue;
    }
    const entero = leerEnteroPalabras(tokens, i);
    if (!entero || entero.valor <= 0) continue;
    enteros.push({ cents: entero.valor * 100, token: tokens.slice(i, i + entero.usados).join(' ') });
    i += entero.usados - 1;
  }
  return { decimales, enteros };
}

function extraerEnterosDigitales(texto: string, cubiertos: { index: number; token: string }[]) {
  const out: { cents: number; token: string }[] = [];
  const re = /(?:s\s*\/\s*)?(\d{1,11})(?!\d)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(texto))) {
    const index = match.index;
    const token = match[0];
    const tapado = cubiertos.some((d) => index >= d.index && index < d.index + d.token.length);
    if (tapado) continue;
    const digitos = match[1];
    const antes = texto.slice(Math.max(0, index - 8), index);
    if (digitos.length >= 8 || /\bruc\s*$/i.test(antes)) continue;
    const cents = Number(digitos) * 100;
    if (cents > 0) out.push({ cents, token });
  }
  return out;
}

function unicos(cents: number[]) {
  return [...new Set(cents)];
}

function titular(texto: string) {
  return texto
    .split(' ')
    .filter(Boolean)
    .map((palabra, i) => {
      if (i > 0 && MENORES.has(palabra)) return palabra;
      return palabra.charAt(0).toUpperCase() + palabra.slice(1);
    })
    .join(' ');
}

function conceptoDe(texto: string, usados: string[]) {
  let resto = ` ${texto} `;
  const extras = [
    ...usados,
    ...TIPOS.flatMap((g) => g.palabras),
    ...CUENTAS.flatMap((g) => g.palabras),
    ...FIADO,
  ].sort((a, b) => b.length - a.length);
  for (const frase of extras) {
    const re = new RegExp(`\\s${frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?=\\s)`, 'g');
    resto = resto.replace(re, ' ');
  }
  resto = resto.replace(/(?:s\s*\/\s*)?\d+(?:[.,]\d{1,2})?/g, ' ');
  const palabras = resto
    .split(' ')
    .filter((token) => token && !RELLENO_CONCEPTO.has(token) && NUMEROS[token] == null && !/^\d/.test(token));
  return titular(palabras.join(' '));
}

function ambitoDe(texto: string): AmbitoVoz {
  if (NEGOCIO.some((palabra) => aparece(texto, palabra))) return 'NEGOCIO';
  if (PERSONAL.some((palabra) => aparece(texto, palabra))) return 'PERSONAL';
  return 'NEGOCIO';
}

function faltantes(parse: {
  montoCents: number | null;
  tipo: TipoMovUi | '';
  cuenta: CuentaBanco | '';
  flags: RiskFlag[];
}): MissingField[] {
  const out: MissingField[] = [];
  if (parse.montoCents == null || parse.flags.includes('falta_monto') || parse.flags.includes('ambiguedad_monto')) {
    out.push('amount');
  }
  if (!parse.tipo || parse.flags.includes('falta_tipo') || parse.flags.includes('ambiguedad_tipo')) out.push('type');
  if (!parse.cuenta || parse.flags.includes('falta_cuenta') || parse.flags.includes('ambiguedad_cuenta')) out.push('account');
  return out;
}

function confianzaDe(input: {
  montoCents: number | null;
  tipo: TipoMovUi | '';
  cuenta: CuentaBanco | '';
  fiado: boolean;
  flags: RiskFlag[];
}) {
  let confidence = 0;
  if (input.montoCents != null) confidence += 0.4;
  if (input.tipo) confidence += 0.3;
  if (input.cuenta) confidence += 0.25;
  if (input.montoCents != null && input.tipo && input.cuenta) confidence += 0.05;
  if (input.fiado) confidence = Math.min(confidence, 0.4);
  if (input.flags.includes('ambiguedad_tipo') || input.flags.includes('ambiguedad_cuenta') || input.flags.includes('ambiguedad_monto')) {
    confidence -= 0.25;
  }
  if (input.montoCents == null) confidence = Math.min(confidence, 0.35);
  return redondearConfianza(confidence);
}

function etiquetaCuentaTransfer(id: CuentaTransfer | '') {
  return CUENTAS_TRANSFER_CHIP.find((c) => c.id === id)?.label || '—';
}

function cuentaTras(texto: string, marca: RegExp): CuentaTransfer | '' {
  const re = new RegExp(marca.source, marca.flags.includes('g') ? marca.flags : `${marca.flags}g`);
  let match: RegExpExecArray | null;
  while ((match = re.exec(texto))) {
    const cola = texto.slice(match.index + match[0].length).trim();
    let mejor: { id: CuentaTransfer; largo: number } | null = null;
    for (const grupo of CUENTAS_TRANSFER) {
      for (const palabra of grupo.palabras) {
        if (cola === palabra || cola.startsWith(`${palabra} `)) {
          if (!mejor || palabra.length > mejor.largo) mejor = { id: grupo.id, largo: palabra.length };
        }
      }
    }
    if (mejor) return mejor.id;
  }
  return '';
}

function scopeDe(texto: string): ScopeTransfer {
  if (NEGOCIO.some((palabra) => aparece(texto, palabra))) return 'NEGOCIO';
  if (PERSONAL.some((palabra) => aparece(texto, palabra))) return 'PERSONAL';
  return 'PUENTE';
}

function feeDe(texto: string): { cents: number | null; token: string } {
  const match = texto.match(/\bcomision(?:\s+de)?\s+(?:s\s*\/\s*)?(\d+)(?:[.,](\d{1,2}))?\b/);
  if (!match) return { cents: null, token: '' };
  const cents = match[2] ? centsDePartes(Number(match[1]), match[2]) : Number(match[1]) * 100;
  return cents > 0 ? { cents, token: match[0] } : { cents: null, token: '' };
}

export function lineaVistaPrevia(parse: FastFinanceParse) {
  if (parse.intent === 'TRANSFER') {
    const monto = parse.montoCents == null ? 'S/ —' : `S/ ${desdeCents(parse.montoCents).toFixed(2)}`;
    const fee = parse.feeCents ? ` · comisión S/ ${desdeCents(parse.feeCents).toFixed(2)}` : '';
    return `Transferencia · ${monto} · ${etiquetaCuentaTransfer(parse.fromAccountId)} → ${etiquetaCuentaTransfer(parse.toAccountId)} · ${parse.scope}${fee}`;
  }
  const tipo =
    parse.tipo === 'entrada' ? 'Entrada' : parse.tipo === 'retiro' ? 'Retiro' : parse.tipo === 'salida' ? 'Salida' : 'Movimiento';
  const monto = parse.montoCents == null ? 'S/ —' : `S/ ${desdeCents(parse.montoCents).toFixed(2)}`;
  const concepto = parse.concepto || '—';
  const cuenta =
    parse.cuenta === 'EFECTIVO'
      ? 'Efectivo'
      : parse.cuenta === 'INTERBANK'
        ? 'Interbank'
        : parse.cuenta || '—';
  return `${tipo} · ${monto} · ${concepto} · ${cuenta} · ${parse.ambito}`;
}

/** Fast-path local: monto exacto, concepto limpio, ámbito y campos faltantes. */
function cantidadDe(texto: string) {
  const unidad = texto.match(/\b(\d{1,4})\s*(?:unidades?|und|u)\b/);
  if (unidad) return Number(unidad[1]);
  const equis = texto.match(/\bx\s*(\d{1,4})\b/);
  if (equis) return Number(equis[1]);
  return null;
}

function sinCantidad(texto: string) {
  return texto
    .replace(/\b\d{1,4}\s*(?:unidades?|und)\b/g, ' ')
    .replace(/\bx\s*\d{1,4}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fastFinanceParser(texto: string): FastFinanceParse {
  const raw = String(texto || '').trim();
  const cantidad = cantidadDe(normalizar(textoParaIntencion(raw) || raw));
  const baseTxt = sinCantidad(quitarRellenoInicial(normalizar(textoParaIntencion(raw) || raw)));
  const digitales = extraerDecimales(baseTxt);
  const hablados = extraerHablados(baseTxt.replace(/[.,]/g, ' '));
  const enterosDig = extraerEnterosDigitales(baseTxt, digitales);
  const decimales = unicos([...digitales.map((d) => d.cents), ...hablados.decimales.map((d) => d.cents)]);
  const enteros = unicos([...enterosDig.map((d) => d.cents), ...hablados.enteros.map((d) => d.cents)]);

  let montoCents: number | null = null;
  let candidatos: number[] = [];
  let ambiguoMonto = false;

  if (decimales.length === 1) {
    montoCents = decimales[0];
    if (digitales.length && !digitales.some((d) => d.cents === montoCents)) {
      montoCents = null;
      ambiguoMonto = true;
    }
  } else if (decimales.length > 1) {
    ambiguoMonto = true;
    candidatos = decimales.map(desdeCents);
  } else if (enteros.length === 1) {
    montoCents = enteros[0];
  } else if (enteros.length > 1) {
    ambiguoMonto = true;
    candidatos = enteros.map(desdeCents);
  }

  if (digitales.length && montoCents != null && !digitales.some((d) => d.cents === montoCents)) {
    montoCents = null;
    ambiguoMonto = true;
    candidatos = unicos(digitales.map((d) => d.cents)).map(desdeCents);
  }

  const sinMonto = baseTxt
    .replace(/(?:s\s*\/\s*)?\d+(?:[.,]\d{1,2})?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = interpretarMovimientoVoz(sinMonto || baseTxt);
  const tipos = hallados(baseTxt, TIPOS);
  const cuentas = hallados(baseTxt, CUENTAS);
  const fiado = FIADO.some((palabra) => aparece(baseTxt, palabra));
  const flags: RiskFlag[] = [];

  if (fiado) flags.push('fiado');
  if (montoCents == null && !ambiguoMonto) flags.push('falta_monto');
  if (ambiguoMonto) flags.push('ambiguedad_monto');
  if (tipos.length > 1) flags.push('ambiguedad_tipo');
  else if (!base.tipo && tipos.length === 0) flags.push('falta_tipo');
  if (cuentas.length > 1) flags.push('ambiguedad_cuenta');
  else if (!base.cuenta && cuentas.length === 0) flags.push('falta_cuenta');

  const tipo = tipos.length === 1 ? tipos[0] : tipos.length > 1 ? '' : base.tipo;
  const cuenta = cuentas.length === 1 ? cuentas[0] : cuentas.length > 1 ? '' : base.cuenta;
  const usadosMonto = [
    ...digitales.map((d) => normalizar(d.token).replace(/s\s*\/\s*/g, '').trim()),
    ...hablados.decimales.map((d) => d.token),
    ...hablados.enteros.map((d) => d.token),
  ];
  const concepto = conceptoDe(baseTxt.replace(/[.,]/g, ' '), usadosMonto);
  const ambito = ambitoDe(baseTxt);
  const transfer = esFraseTransferencia(baseTxt);
  const fee = transfer ? feeDe(baseTxt) : { cents: null, token: '' };
  if (transfer && fee.cents != null) {
    const decSinFee = decimales.filter((c) => c !== fee.cents);
    const entSinFee = enteros.filter((c) => c !== fee.cents);
    if (decSinFee.length === 1) {
      montoCents = decSinFee[0];
      ambiguoMonto = false;
      candidatos = [];
    } else if (decSinFee.length === 0 && entSinFee.length === 1) {
      montoCents = entSinFee[0];
      ambiguoMonto = false;
      candidatos = [];
    }
  }
  let fromAccountId: CuentaTransfer | '' = '';
  let toAccountId: CuentaTransfer | '' = '';
  if (transfer) {
    fromAccountId = cuentaTras(baseTxt, /\b(?:de|desde)\s+/);
    toAccountId = cuentaTras(baseTxt, /\b(?:a|hacia)\s+/);
    if (fee.cents != null && montoCents === fee.cents && candidatos.length === 0) {
      const otros = [...decimales, ...enteros].filter((c) => c !== fee.cents);
      if (otros.length === 1) montoCents = otros[0];
    }
  }
  const habladoSolo = digitales.length === 0 && enterosDig.length === 0;
  if (habladoSolo && montoCents != null && [1300, 3000, 3300].includes(montoCents)) {
    candidatos = [13, 30, 33];
    montoCents = null;
    ambiguoMonto = true;
    if (!flags.includes('ambiguedad_monto')) flags.push('ambiguedad_monto');
  }
  if (montoCents != null && (!Number.isInteger(montoCents) || montoCents <= 0)) {
    montoCents = null;
    if (!flags.includes('falta_monto')) flags.push('falta_monto');
  }
  if (montoCents != null && montoCents >= MONTO_ALTO_CENTS && !flags.includes('monto_alto')) {
    flags.push('monto_alto');
  }
  const missing = transfer
    ? ([
        montoCents == null ? 'amount' : null,
        !fromAccountId ? 'from' : null,
        !toAccountId || toAccountId === fromAccountId ? 'to' : null,
      ].filter(Boolean) as MissingField[])
    : faltantes({ montoCents, tipo, cuenta, flags });
  if (transfer) {
    flags.length = 0;
    if (montoCents == null) flags.push(ambiguoMonto ? 'ambiguedad_monto' : 'falta_monto');
    if (montoCents != null && montoCents >= MONTO_ALTO_CENTS) flags.push('monto_alto');
    if (!fromAccountId || !toAccountId || fromAccountId === toAccountId) flags.push('falta_cuenta');
  }
  const scope = transfer ? scopeDe(baseTxt) : ambito === 'PERSONAL' ? 'PERSONAL' : 'NEGOCIO';
  const confidence = transfer
    ? redondearConfianza(
        (montoCents != null ? 0.4 : 0) + (fromAccountId ? 0.25 : 0) + (toAccountId && toAccountId !== fromAccountId ? 0.3 : 0) + 0.05
      )
    : confianzaDe({ montoCents, tipo, cuenta, fiado, flags });

  return {
    texto: raw,
    raw_transcript: raw,
    intent: transfer ? 'TRANSFER' : 'MOVIMIENTO',
    tipo: transfer ? '' : tipo,
    monto: montoCents == null ? null : desdeCents(montoCents),
    montoCents,
    amount: montoCents == null ? null : desdeCents(montoCents),
    cuenta: transfer ? '' : cuenta,
    fromAccountId,
    toAccountId: toAccountId === fromAccountId ? '' : toAccountId,
    concepto: transfer ? `Transferencia ${etiquetaCuentaTransfer(fromAccountId)} a ${etiquetaCuentaTransfer(toAccountId)}` : concepto,
    nota: concepto,
    ambito: scope === 'PERSONAL' ? 'PERSONAL' : 'NEGOCIO',
    scope,
    feeAmount: fee.cents == null ? null : desdeCents(fee.cents),
    feeCents: fee.cents,
    confidence: transfer && missing.length ? Math.min(confidence, 0.7) : confidence,
    risk_flags: flags,
    missing_fields: missing,
    candidatosMonto: candidatos,
    fiado: transfer ? false : fiado,
    cantidad: cantidad && cantidad > 0 ? cantidad : null,
  };
}

export function puedeAutoAsentar(parse: FastFinanceParse) {
  if (parse.intent === 'TRANSFER') {
    return (
      parse.confidence >= 0.85 &&
      parse.montoCents != null &&
      Boolean(parse.fromAccountId) &&
      Boolean(parse.toAccountId) &&
      parse.fromAccountId !== parse.toAccountId &&
      parse.missing_fields.length === 0 &&
      !parse.risk_flags.includes('monto_alto')
    );
  }
  return (
    parse.confidence >= 0.85 &&
    parse.montoCents != null &&
    parse.missing_fields.length === 0 &&
    !parse.risk_flags.some((flag) => RISK_CRITICOS.has(flag))
  );
}

export function confirmarMontoAlto(parse: FastFinanceParse): FastFinanceParse {
  return {
    ...parse,
    risk_flags: parse.risk_flags.filter((flag) => flag !== 'monto_alto'),
    confidence: Math.max(parse.confidence, 0.9),
  };
}

export function completarParse(
  parse: FastFinanceParse,
  extra: Partial<
    Pick<FastFinanceParse, 'tipo' | 'cuenta' | 'fiado' | 'monto' | 'ambito' | 'fromAccountId' | 'toAccountId' | 'scope'>
  >
): FastFinanceParse {
  const tipo = extra.tipo ?? parse.tipo;
  const cuenta = extra.cuenta ?? parse.cuenta;
  const fiado = extra.fiado ?? parse.fiado;
  const ambito = extra.ambito ?? parse.ambito;
  const fromAccountId = extra.fromAccountId ?? parse.fromAccountId;
  const toAccountId = extra.toAccountId ?? parse.toAccountId;
  const scope = extra.scope ?? parse.scope;
  const montoCents =
    extra.monto != null && Number.isFinite(extra.monto) ? centsDeMonto(extra.monto) : parse.montoCents;
  if (parse.intent === 'TRANSFER') {
    const missing: MissingField[] = [];
    if (montoCents == null) missing.push('amount');
    if (!fromAccountId) missing.push('from');
    if (!toAccountId || toAccountId === fromAccountId) missing.push('to');
    const flags: RiskFlag[] = [];
    if (montoCents == null) flags.push('falta_monto');
    if (missing.includes('from') || missing.includes('to')) flags.push('falta_cuenta');
    return {
      ...parse,
      fromAccountId,
      toAccountId: toAccountId === fromAccountId ? '' : toAccountId,
      scope,
      montoCents,
      monto: montoCents == null ? null : desdeCents(montoCents),
      amount: montoCents == null ? null : desdeCents(montoCents),
      concepto: `Transferencia ${etiquetaCuentaTransfer(fromAccountId)} a ${etiquetaCuentaTransfer(toAccountId === fromAccountId ? '' : toAccountId)}`,
      confidence: missing.length ? 0.7 : 0.95,
      risk_flags: flags,
      missing_fields: missing,
      candidatosMonto: montoCents == null ? parse.candidatosMonto : [],
    };
  }
  const flags: RiskFlag[] = [];
  if (fiado) flags.push('fiado');
  if (montoCents == null) flags.push('falta_monto');
  if (!tipo) flags.push('falta_tipo');
  if (!cuenta) flags.push('falta_cuenta');
  const missing = faltantes({ montoCents, tipo, cuenta, flags });

  return {
    ...parse,
    tipo,
    cuenta,
    fiado,
    ambito,
    montoCents,
    monto: montoCents == null ? null : desdeCents(montoCents),
    amount: montoCents == null ? null : desdeCents(montoCents),
    confidence: confianzaDe({ montoCents, tipo, cuenta, fiado, flags }),
    risk_flags: flags,
    missing_fields: missing,
    candidatosMonto: montoCents == null ? parse.candidatosMonto : [],
  };
}
