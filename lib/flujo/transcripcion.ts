export type BufferVoz = {
  finales: string[];
  sesion: string;
  interim: string;
};

export type TrozoVoz = {
  isFinal?: boolean;
  0?: { transcript?: string };
};

export function bufferVacio(): BufferVoz {
  return { finales: [], sesion: '', interim: '' };
}

function norm(texto: string) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function sinDecimales(texto: string) {
  return norm(texto).replace(/(\d+)[.,]\d{1,2}/g, '$1');
}

function montosDe(texto: string) {
  return [...String(texto || '').matchAll(/(\d+)[.,](\d{1,2})/g)].map((m) => ({
    entero: m[1],
    frac: m[2].padEnd(2, '0'),
    raw: m[0],
  }));
}

/** No usar en la fusión: reescribe dígitos en silencio (2.00 vuelve a 2.50). */
export function conservarDecimales(previo: string, siguiente: string) {
  const antes = montosDe(previo);
  if (!antes.length) return siguiente;
  let out = String(siguiente || '');
  for (const monto of antes) {
    if (monto.frac === '00') continue;
    const plano = new RegExp(`(^|[^\\d])${monto.entero}(?:[.,]00)?(?![\\d.,])`);
    if (montosDe(out).some((m) => m.entero === monto.entero && m.frac === monto.frac)) continue;
    if (plano.test(out)) {
      const decimal = monto.raw.includes(',') ? `${monto.entero},${monto.frac}` : `${monto.entero}.${monto.frac}`;
      out = out.replace(plano, `$1${decimal}`);
    }
  }
  return out;
}

function limpio(texto: string) {
  return String(texto || '').replace(/\s+/g, ' ').trim();
}

/** Une dos trozos sin repetir un parcial que ya estaba o que solo se alargó. */
export function fundirFrase(base: string, extra: string): string {
  const a = limpio(base);
  const b = limpio(extra);
  if (!a) return b;
  if (!b) return a;
  const na = norm(a);
  const nb = norm(b);
  if (na === nb) return a.length >= b.length ? a : b;
  if (sinDecimales(a) === sinDecimales(b) && montosDe(a).some((m, i) => montosDe(b)[i] && m.frac !== montosDe(b)[i].frac)) {
    return b;
  }
  if (nb.startsWith(na)) return b;
  if (na.startsWith(nb)) return a;
  if (na.includes(nb)) return a;
  if (nb.includes(na)) return b;

  const wa = na.split(' ');
  const wb = nb.split(' ');
  const max = Math.min(wa.length, wb.length);
  for (let k = max; k >= 1; k -= 1) {
    if (wa.slice(-k).join(' ') === wb.slice(0, k).join(' ')) {
      const cola = b.split(/\s+/).slice(k).join(' ');
      return limpio(`${a} ${cola}`);
    }
  }
  return limpio(`${a} ${b}`);
}

export function textoDeBuffer(buf: BufferVoz) {
  const base = buf.finales.reduce((acc, parte) => fundirFrase(acc, parte), '');
  return fundirFrase(base, fundirFrase(buf.sesion, buf.interim));
}

/** Solo el último interim limpio y los finales ya deduplicados. */
export function aplicarResultados(buf: BufferVoz, results: ArrayLike<TrozoVoz>) {
  let sesion = '';
  let interim = '';
  for (let i = 0; i < results.length; i += 1) {
    const item = results[i];
    const piece = limpio(String(item?.[0]?.transcript || ''));
    if (!piece) continue;
    if (item.isFinal) {
      sesion = fundirFrase(sesion, piece);
      interim = '';
    } else {
      interim = piece;
    }
  }
  buf.sesion = sesion;
  buf.interim = interim;
  return textoDeBuffer(buf);
}

const VERBOS_TRANSFER = [
  'saque',
  'sacar',
  'saca',
  'yapee',
  'transferi',
  'transferir',
  'pase',
  'pasar',
  'pasa',
  'mande',
  'mandar',
  'envie',
  'enviar',
];

/** Deja “de” y “a”: marcan origen y destino de una transferencia. */
export function textoParaIntencion(texto: string) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function esFraseTransferencia(texto: string) {
  const t = textoParaIntencion(texto);
  const verbo = VERBOS_TRANSFER.some((v) => new RegExp(`(?:^|\\s)${v}(?:\\s|$)`).test(t));
  const cuentas = /\b(bcp|bbva|interbank|efectivo|yape|plin|caja|pasarela|liquidar)\b/.test(t);
  const puente = /\b(de|desde)\b/.test(t) && /\b(a|hacia)\b/.test(t);
  const incompleta = verbo && cuentas && /\b(de|desde|a|hacia)\b/.test(t);
  return cuentas && (puente || incompleta);
}

export function cerrarSesion(buf: BufferVoz) {
  const pieza = fundirFrase(buf.sesion, buf.interim);
  if (pieza) {
    const prev = buf.finales[buf.finales.length - 1] || '';
    if (!prev) buf.finales.push(pieza);
    else buf.finales[buf.finales.length - 1] = fundirFrase(prev, pieza);
  }
  buf.sesion = '';
  buf.interim = '';
  return textoDeBuffer(buf);
}
