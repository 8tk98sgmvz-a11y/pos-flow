export function money(n: number) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function pct(parte: number, total: number) {
  const t = Number(total || 0);
  if (t <= 0) return 0;
  return money((Number(parte || 0) / t) * 100);
}

export function esFiado(canal?: string) {
  return String(canal || '').toUpperCase() === 'FIADO';
}

export function esCajon(canal?: string) {
  const c = String(canal || 'EFECTIVO').toUpperCase();
  return c === 'EFECTIVO';
}

export function esDigital(canal?: string) {
  const c = String(canal || '').toUpperCase();
  return (
    c === 'YAPE' ||
    c === 'PLIN' ||
    c === 'TARJETA' ||
    c === 'BANCO' ||
    c === 'TRANSFERENCIA' ||
    c === 'CCI' ||
    c === 'BCP' ||
    c === 'BBVA' ||
    c === 'INTERBANK'
  );
}

/** Instante real. Una fecha sola (YYYY-MM-DD) es el día de Lima, no medianoche UTC. */
export function instanteNegocio(input?: string | Date | null) {
  if (input == null || input === '') return new Date();
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const raw = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(`${raw}T17:00:00.000Z`);
  let iso = raw.includes('T') ? raw : raw.replace(' ', 'T');
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso)) iso += 'Z';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Día de negocio en Lima (UTC-5). La misma venta cae en el mismo día en Resumen, Flujo y POS. */
export function diaNegocio(input?: string | Date | null) {
  const d = instanteNegocio(input);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/** Hora de Lima, 0–23, para agrupar el día. */
export function horaNegocio(input?: string | Date | null) {
  const d = instanteNegocio(input);
  if (!d) return -1;
  const hora = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(d);
  return Number(hora);
}

export type CuadreVentas = {
  movimientos: number;
  cobradas: number;
  fiadosN: number;
  entradas: number;
  fiadosMonto: number;
  efectivo: number;
  digital: number;
};

export type ParteMonto = { canal: string; monto: number };

const CANALES_PARTE = new Set(['EFECTIVO', 'YAPE', 'PLIN', 'TARJETA', 'TRANSFERENCIA', 'CCI']);

/** Partes de un cobro dividido. Sin partes, la venta cuenta entera en su canal. */
export function leerPartes(raw: unknown, canal: string | undefined, monto: number): ParteMonto[] {
  const lista = Array.isArray(raw)
    ? raw
    : typeof raw === 'string' && raw.trim().startsWith('[')
      ? safeJson(raw)
      : null;
  if (Array.isArray(lista) && lista.length) {
    const partes = lista
      .map((p) => {
        const row = p as { canal?: string; monto?: number };
        return {
          canal: String(row?.canal || '').toUpperCase(),
          monto: money(Number(row?.monto || 0)),
        };
      })
      .filter((p) => CANALES_PARTE.has(p.canal) && p.monto !== 0);
    if (partes.length) return partes;
  }
  return [{ canal: String(canal || 'EFECTIVO').toUpperCase(), monto: money(monto) }];
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Valida un cobro dividido. Devuelve null si no hay partes. */
export function normalizarPartes(raw: unknown, total: number): ParteMonto[] | null {
  if (raw == null || raw === '') return null;
  if (!Array.isArray(raw)) throw new Error('El pago dividido no es válido');
  if (!raw.length) return null;
  const mapa = new Map<string, number>();
  for (const item of raw) {
    const row = item as { canal?: string; monto?: number };
    const canal = String(row?.canal || '').toUpperCase();
    if (!CANALES_PARTE.has(canal)) throw new Error('Método de pago no válido');
    const monto = money(Number(row?.monto || 0));
    if (monto <= 0) continue;
    mapa.set(canal, money((mapa.get(canal) || 0) + monto));
  }
  const partes = [...mapa.entries()].map(([canal, monto]) => ({ canal, monto }));
  if (partes.length < 2) return null;
  const suma = money(partes.reduce((acc, p) => acc + p.monto, 0));
  if (Math.abs(suma - money(total)) > 0.02) throw new Error('El pago dividido no cuadra con el total');
  return partes;
}

export function brutoTarjetaDe(v: { montoTotal?: number; canal?: string; estado?: string; partes?: unknown }) {
  const estado = String(v.estado || '').toUpperCase();
  if (estado === 'ANULADA' || estado === 'ESPERA_PAGO' || estado === 'CAMBIO') return 0;
  return money(
    leerPartes(v.partes, v.canal, Number(v.montoTotal || 0))
      .filter((p) => p.canal === 'TARJETA')
      .reduce((acc, p) => acc + p.monto, 0)
  );
}

/** Solo la porción en efectivo entra al cajón. Yape, Plin y tarjeta no. */
export function efectivoDeVenta(v: { montoTotal?: number; canal?: string; estado?: string; partes?: unknown }) {
  const estado = String(v.estado || '').toUpperCase();
  if (estado === 'ANULADA' || estado === 'ESPERA_PAGO' || estado === 'CAMBIO') return 0;
  return money(
    leerPartes(v.partes, v.canal, Number(v.montoTotal || 0))
      .filter((p) => p.canal === 'EFECTIVO')
      .reduce((acc, p) => acc + p.monto, 0)
  );
}

/** movimientos = cobradas + fiados. entradas = efectivo + digital. El fiado no entra a caja. */
export function cuadrarVentas(
  ventas: { montoTotal?: number; canal?: string; estado?: string; partes?: unknown }[]
): CuadreVentas {
  const cuadre: CuadreVentas = {
    movimientos: 0,
    cobradas: 0,
    fiadosN: 0,
    entradas: 0,
    fiadosMonto: 0,
    efectivo: 0,
    digital: 0,
  };
  for (const v of ventas) {
    const estado = String(v.estado || '').toUpperCase();
    if (estado === 'ANULADA' || estado === 'ESPERA_PAGO' || estado === 'CAMBIO') continue;
    const esDevolucion = estado === 'DEVOLUCION';
    const monto = money(Number(v.montoTotal || 0));
    if (esFiado(v.canal)) {
      if (!esDevolucion) {
        cuadre.movimientos += 1;
        cuadre.fiadosN += 1;
      }
      cuadre.fiadosMonto = money(cuadre.fiadosMonto + monto);
      continue;
    }
    if (!esDevolucion) {
      cuadre.movimientos += 1;
      cuadre.cobradas += 1;
    }
    for (const parte of leerPartes(v.partes, v.canal, monto)) {
      cuadre.entradas = money(cuadre.entradas + parte.monto);
      if (esDigital(parte.canal)) cuadre.digital = money(cuadre.digital + parte.monto);
      else cuadre.efectivo = money(cuadre.efectivo + parte.monto);
    }
  }
  return cuadre;
}
