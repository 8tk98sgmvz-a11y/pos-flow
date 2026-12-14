import { money } from '@/lib/money';

/** Los que cada empresa conecta sola. Otro proveedor se agrega aquí y con su adaptador. */
export const PROVEEDORES = ['izipay', 'culqi', 'manual'] as const;
export type ProveedorPago = (typeof PROVEEDORES)[number];

export const ESTADOS_PAGO = ['pending', 'authorized', 'paid', 'failed', 'refunded', 'settled'] as const;
export type EstadoPago = (typeof ESTADOS_PAGO)[number];

export type ModoPasarela = 'manual' | 'sandbox' | 'produccion';
export type EstadoConexion = 'activo' | 'sandbox' | 'desconectado' | 'manual';

export type ConfigPasarela = {
  proveedor: ProveedorPago;
  modo: ModoPasarela;
  activo: boolean;
  shopId: string;
  publicKey: string;
  /** Solo en servidor. El cliente nunca recibe este valor. */
  secreto?: string;
  secretoConfigurado: boolean;
  /** Clave pública RSA de Izipay. No es un secreto. */
  llaveRsa: string;
  comisionPct: number;
  cuentaBanco: string;
};

export type PasarelaPublica = Omit<ConfigPasarela, 'secreto'> & {
  nombre: string;
  estadoConexion: EstadoConexion;
  /** Ruta, sin dominio. */
  rutaWebhook: string;
  /** URL lista para el panel de Izipay o Culqi. */
  urlWebhook: string;
};

export type Liquidacion = {
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
};

export type CrearIntento = {
  ventaId: string;
  montoBruto: number;
  descripcion?: string;
};

export type IntentoPago = Liquidacion & {
  proveedor: ProveedorPago;
  referenciaExterna: string;
  estado: EstadoPago;
  modo: ModoPasarela;
  /** Página donde el cliente paga. En Culqi es el link de Culqi; en Izipay, la página de esta tienda. */
  urlPago?: string;
};

export type EventoWebhook = {
  eventId: string;
  referenciaExterna: string;
  estado: EstadoPago;
  montoBruto?: number;
  /** Otras claves para hallar el cobro, por ejemplo el token del link. */
  aliases?: string[];
};

export type WebhookEntrada = {
  raw: string;
  firma?: string;
  body: unknown;
};

/**
 * Un adaptador por pasarela. Escritorio y móvil no implementan cobro:
 * llaman al mismo servicio, que elige el adaptador.
 */
export interface PaymentProviderAdapter {
  id: ProveedorPago;
  nombre: string;
  createPaymentIntent(input: CrearIntento, config: ConfigPasarela): Promise<IntentoPago>;
  verifyPaymentStatus(referencia: string, config: ConfigPasarela): Promise<EstadoPago>;
  handleWebhook(input: WebhookEntrada, config: ConfigPasarela): Promise<EventoWebhook>;
}

export const NOMBRES_PASARELA: Record<ProveedorPago, string> = {
  izipay: 'Izipay',
  culqi: 'Culqi',
  manual: 'POS físico / Manual',
};

export const ETIQUETA_ESTADO: Record<EstadoPago, string> = {
  pending: 'Pendiente',
  authorized: 'Autorizado',
  paid: 'Cobrado',
  failed: 'Fallido',
  refunded: 'Devuelto',
  settled: 'Liquidado',
};

export function esProveedor(raw: string): raw is ProveedorPago {
  return (PROVEEDORES as readonly string[]).includes(raw);
}

export function normalizarEstado(raw: unknown): EstadoPago {
  const s = String(raw || '').toLowerCase();
  if ((ESTADOS_PAGO as readonly string[]).includes(s)) return s as EstadoPago;
  if (s === 'approved' || s === 'captured' || s === 'success') return 'paid';
  if (s === 'accredited' || s === 'liquidado') return 'settled';
  if (s === 'rejected' || s === 'error') return 'failed';
  if (s === 'refund' || s === 'chargeback') return 'refunded';
  if (s === 'authorized' || s === 'autorizado') return 'authorized';
  return 'pending';
}

export function calcularLiquidacion(montoBruto: number, comisionPct: number): Liquidacion {
  const bruto = money(montoBruto);
  const pct = Math.max(0, Number(comisionPct) || 0);
  const comisionMonto = money((bruto * pct) / 100);
  return {
    montoBruto: bruto,
    comisionPct: money(pct),
    comisionMonto,
    montoNeto: money(bruto - comisionMonto),
  };
}

export function credencialesListas(
  p: Pick<ConfigPasarela, 'proveedor' | 'shopId' | 'publicKey' | 'secretoConfigurado' | 'llaveRsa'>
) {
  if (p.proveedor === 'manual') return true;
  if (p.proveedor === 'culqi') return Boolean(p.publicKey.trim() && p.secretoConfigurado);
  return Boolean(p.shopId.trim() && p.publicKey.trim() && p.secretoConfigurado && p.llaveRsa.trim());
}

export function estadoConexion(
  p: Pick<ConfigPasarela, 'proveedor' | 'activo' | 'modo' | 'shopId' | 'publicKey' | 'secretoConfigurado' | 'llaveRsa'>
): EstadoConexion {
  if (!p.activo) return 'desconectado';
  if (p.proveedor === 'manual') return 'manual';
  if (p.modo === 'manual' || !credencialesListas(p)) return 'desconectado';
  if (p.modo === 'sandbox') return 'sandbox';
  return 'activo';
}

export function rutaWebhook(proveedor: ProveedorPago, token: string) {
  return `/api/pagos/webhook/${proveedor}?token=${encodeURIComponent(token)}`;
}

export function urlWebhookPublica(origen: string, proveedor: ProveedorPago, token: string) {
  const ruta = rutaWebhook(proveedor, token);
  const base = origen.trim().replace(/\/$/, '');
  return base ? `${base}${ruta}` : ruta;
}

export type PagoVista = {
  id: string;
  ventaId: string;
  proveedor: ProveedorPago;
  referenciaExterna: string;
  estado: EstadoPago;
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
  modo: ModoPasarela;
  createdAt: string;
};

export type ResumenPasarelas = {
  porLiquidarBruto: number;
  porLiquidarNeto: number;
  liquidadoNeto: number;
  comisiones: number;
  nPendientes: number;
};

const PENDIENTE = new Set<EstadoPago>(['pending', 'authorized', 'paid']);

/** pending/authorized/paid esperan el banco. settled ya se puede contar como liquidado. */
export function resumenPasarelas(pagos: PagoVista[]): ResumenPasarelas {
  const out: ResumenPasarelas = {
    porLiquidarBruto: 0,
    porLiquidarNeto: 0,
    liquidadoNeto: 0,
    comisiones: 0,
    nPendientes: 0,
  };
  for (const p of pagos) {
    if (p.estado === 'failed' || p.estado === 'refunded') continue;
    out.comisiones = money(out.comisiones + p.comisionMonto);
    if (p.estado === 'settled') {
      out.liquidadoNeto = money(out.liquidadoNeto + p.montoNeto);
      continue;
    }
    if (PENDIENTE.has(p.estado)) {
      out.nPendientes += 1;
      out.porLiquidarBruto = money(out.porLiquidarBruto + p.montoBruto);
      out.porLiquidarNeto = money(out.porLiquidarNeto + p.montoNeto);
    }
  }
  return out;
}
