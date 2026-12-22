import type { CuentaBanco } from '@/lib/cuentas-banco';
import { money } from '@/lib/money';
import type { TipoMovUi } from './naturaleza';

export type MovimientoVoz = {
  tipo: TipoMovUi | '';
  monto: number | null;
  cuenta: CuentaBanco | '';
  nota: string;
  texto: string;
};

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
  { id: 'BCP', palabras: ['bcp', 'banco de credito', 'credito', 'yape'] },
  { id: 'BBVA', palabras: ['bbva', 'continental', 'plin'] },
  { id: 'INTERBANK', palabras: ['interbank', 'inter bank', 'ibk', 'transferencia'] },
];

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

const RELLENO = new Set([
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'un',
  'una',
  'en',
  'por',
  'para',
  'a',
  'al',
  'con',
  'y',
  'sol',
  'soles',
  'movimiento',
  'registra',
  'registrar',
  'anota',
  'anotar',
  'haz',
  'hacer',
  'pon',
  'poner',
]);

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

function primeraPalabra(texto: string, palabras: string[]) {
  let mejor: { palabra: string; indice: number } | null = null;
  for (const palabra of palabras) {
    const re = new RegExp(`(?:^|\\s)${palabra.replace(/\s+/g, '\\s+')}(?:\\s|$)`);
    const match = re.exec(` ${texto} `);
    if (!match) continue;
    const indice = match.index;
    if (!mejor || indice < mejor.indice || (indice === mejor.indice && palabra.length > mejor.palabra.length)) {
      mejor = { palabra, indice };
    }
  }
  return mejor;
}

function leerTipo(texto: string): { tipo: TipoMovUi | ''; usado: string } {
  let elegido: { tipo: TipoMovUi; usado: string; indice: number } | null = null;
  for (const grupo of TIPOS) {
    const hallado = primeraPalabra(texto, grupo.palabras);
    if (!hallado) continue;
    if (!elegido || hallado.indice < elegido.indice) {
      elegido = { tipo: grupo.id, usado: hallado.palabra, indice: hallado.indice };
    }
  }
  return elegido ? { tipo: elegido.tipo, usado: elegido.usado } : { tipo: '', usado: '' };
}

function leerCuenta(texto: string): { cuenta: CuentaBanco | ''; usado: string } {
  let elegido: { cuenta: CuentaBanco; usado: string; indice: number } | null = null;
  for (const grupo of CUENTAS) {
    const hallado = primeraPalabra(texto, grupo.palabras);
    if (!hallado) continue;
    if (
      !elegido ||
      hallado.indice < elegido.indice ||
      (hallado.indice === elegido.indice && hallado.palabra.length > elegido.usado.length)
    ) {
      elegido = { cuenta: grupo.id, usado: hallado.palabra, indice: hallado.indice };
    }
  }
  return elegido ? { cuenta: elegido.cuenta, usado: elegido.usado } : { cuenta: '', usado: '' };
}

function valorNumeroPalabras(tokens: string[], desde: number) {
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

function leerMonto(texto: string): { monto: number | null; usado: string } {
  const digital = texto.match(/\b(\d+)(?:[.,](\d{1,2}))?\b/);
  if (digital) {
    const entero = Number(digital[1]);
    const dec = digital[2] ? Number(digital[2].padEnd(2, '0')) : 0;
    const monto = money(entero + dec / 100);
    return monto > 0 ? { monto, usado: digital[0] } : { monto: null, usado: '' };
  }

  const tokens = texto.split(' ').filter(Boolean);
  for (let i = 0; i < tokens.length; i += 1) {
    const leido = valorNumeroPalabras(tokens, i);
    if (!leido || leido.valor <= 0) continue;
    let monto = leido.valor;
    let usados = leido.usados;
    const siguiente = tokens[i + usados];
    const despues = tokens[i + usados + 1];
    if ((siguiente === 'con' || siguiente === 'punto') && despues) {
      const cents = NUMEROS[despues] ?? Number(despues);
      if (Number.isFinite(cents) && cents >= 0 && cents < 100) {
        monto = money(monto + cents / 100);
        usados += 2;
      }
    } else if (siguiente === 'y' && tokens[i + usados + 1] === 'medio') {
      monto = money(monto + 0.5);
      usados += 2;
    }
    return { monto, usado: tokens.slice(i, i + usados).join(' ') };
  }
  return { monto: null, usado: '' };
}

function quitarFrase(texto: string, frase: string) {
  if (!frase) return texto;
  const re = new RegExp(`(?:^|\\s)${frase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?=\\s|$)`);
  return texto.replace(re, ' ').replace(/\s+/g, ' ').trim();
}

function leerNota(texto: string, usados: string[]) {
  let resto = texto;
  const extras = [
    ...usados,
    ...TIPOS.flatMap((grupo) => grupo.palabras),
    ...CUENTAS.flatMap((grupo) => grupo.palabras),
  ].sort((a, b) => b.length - a.length);
  for (const usado of extras) resto = quitarFrase(resto, usado);
  const nota = resto
    .split(' ')
    .filter((token) => token && !RELLENO.has(token) && NUMEROS[token] == null && !/^\d+(?:[.,]\d{1,2})?$/.test(token))
    .join(' ')
    .trim();
  return nota;
}

/** Interpreta una frase hablada y deja vacío lo que no se entiende. */
export function interpretarMovimientoVoz(texto: string): MovimientoVoz {
  const limpio = normalizar(texto);
  const tipo = leerTipo(limpio);
  const cuenta = leerCuenta(limpio);
  const monto = leerMonto(limpio);
  return {
    tipo: tipo.tipo,
    monto: monto.monto,
    cuenta: cuenta.cuenta,
    nota: leerNota(limpio, [tipo.usado, cuenta.usado, monto.usado]),
    texto: String(texto || '').trim(),
  };
}
