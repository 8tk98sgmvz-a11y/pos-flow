import { fastFinanceParser, type FastFinanceParse } from '@/lib/flujo/fast-finance-parser';
import { textoParaIntencion } from '@/lib/flujo/transcripcion';

export type IntencionCaja =
  | 'venta'
  | 'cobro'
  | 'yape'
  | 'plin'
  | 'transferencia'
  | 'ruc'
  | 'igv'
  | 'vuelto'
  | 'devolucion'
  | 'cierre'
  | 'movimiento';

export type AccionVoz = 'asentar' | 'confirmar' | 'abrir_cierre' | 'abrir_caja' | 'solo_ruc';

export type LecturaVoz = FastFinanceParse & {
  intencion: IntencionCaja;
  accion: AccionVoz;
  ruc: string;
  cantidad: number | null;
};

function tiene(texto: string, palabras: string[]) {
  return palabras.some((palabra) => new RegExp(`(?:^|\\s)${palabra}(?:\\s|$)`).test(` ${texto} `));
}

export function rucDe(texto: string) {
  const t = textoParaIntencion(texto);
  const marcado = t.match(/\bruc\s*(\d{8,11})\b/);
  if (marcado) return marcado[1];
  const suelto = t.match(/\b(\d{11})\b/);
  return suelto ? suelto[1] : '';
}

export function intencionDe(literal: string): IntencionCaja {
  const t = textoParaIntencion(literal);
  if (tiene(t, ['cierre', 'cerrar caja', 'cierre de caja', 'arquear', 'arqueo'])) return 'cierre';
  if (tiene(t, ['devolucion', 'devolver', 'devuelve', 'retorno'])) return 'devolucion';
  if (/\btransfer/.test(t) || (/\b(de|desde)\b/.test(t) && /\b(a|hacia)\b/.test(t) && /\b(bcp|bbva|interbank|efectivo|yape|plin)\b/.test(t))) {
    return 'transferencia';
  }
  if (tiene(t, ['vuelto', 'vuelta'])) return 'vuelto';
  if (tiene(t, ['igv'])) return 'igv';
  if (rucDe(literal) && !/\b(soles?|yape|plin|venta|cobr)/.test(t)) return 'ruc';
  if (tiene(t, ['yape', 'yapee'])) return 'yape';
  if (tiene(t, ['plin'])) return 'plin';
  if (tiene(t, ['cobro', 'cobre', 'cobrar', 'cobrado'])) return 'cobro';
  if (tiene(t, ['venta', 'vendi', 'vendio', 'vender'])) return 'venta';
  if (rucDe(literal)) return 'ruc';
  return 'movimiento';
}

export function leerVozLiteral(literal: string): LecturaVoz {
  const raw = String(literal || '').trim();
  const parse = fastFinanceParser(raw);
  const intencion = intencionDe(raw);
  const ruc = rucDe(raw);
  const cantidad = parse.cantidad ?? null;

  if (intencion === 'cierre') {
    return { ...parse, raw_transcript: raw, texto: raw, intencion, accion: 'abrir_cierre', ruc, cantidad };
  }
  if (intencion === 'devolucion') {
    return { ...parse, raw_transcript: raw, texto: raw, intencion, accion: 'abrir_caja', ruc, cantidad };
  }
  if (intencion === 'ruc' && parse.montoCents == null) {
    return { ...parse, raw_transcript: raw, texto: raw, intencion, accion: 'solo_ruc', ruc, cantidad };
  }

  const incompleto = parse.missing_fields.length > 0 || parse.risk_flags.includes('monto_alto') || parse.risk_flags.includes('ambiguedad_monto');
  return {
    ...parse,
    raw_transcript: raw,
    texto: raw,
    intencion,
    accion: incompleto ? 'confirmar' : 'asentar',
    ruc,
    cantidad,
  };
}
