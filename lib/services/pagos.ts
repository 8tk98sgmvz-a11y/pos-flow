/**
 * Fachada de cobros para la UI (POS, Ajustes, Flujo).
 * La persistencia y los adaptadores viven en el servidor; aquí solo hay contrato y fetch.
 */
export {
  calcularLiquidacion,
  ETIQUETA_ESTADO,
  estadoConexion,
  NOMBRES_PASARELA,
  PROVEEDORES,
  resumenPasarelas,
  rutaWebhook,
  urlWebhookPublica,
  type EstadoConexion,
  type EstadoPago,
  type ModoPasarela,
  type PagoVista,
  type PasarelaPublica,
  type ProveedorPago,
  type ResumenPasarelas,
} from './pagos/contrato';

import { pingLive } from '@/lib/live';
import type { ModoPasarela, PagoVista, PasarelaPublica, ProveedorPago } from './pagos/contrato';

export async function listarPasarelas(): Promise<PasarelaPublica[]> {
  const res = await fetch('/api/pagos/pasarelas', { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudieron leer las pasarelas');
  return Array.isArray(data) ? (data as PasarelaPublica[]) : [];
}

export async function guardarPasarela(input: {
  proveedor: ProveedorPago;
  modo: PasarelaPublica['modo'];
  activo: boolean;
  shopId: string;
  publicKey: string;
  secreto?: string;
  comisionPct: number;
  cuentaBanco: string;
  llaveRsa?: string;
}): Promise<PasarelaPublica> {
  const res = await fetch('/api/pagos/pasarelas', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo guardar la pasarela');
  pingLive();
  return data as PasarelaPublica;
}

export async function probarPasarela(input: {
  proveedor: ProveedorPago;
  modo?: ModoPasarela;
  shopId?: string;
  publicKey?: string;
  secreto?: string;
}) {
  const res = await fetch('/api/pagos/probar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'La prueba no respondió');
  return data as { ok: boolean; mensaje: string };
}

export type IntentoCobro = {
  pagoId: string;
  ventaId: string;
  url: string;
  qr?: string;
  estado: 'pending' | 'paid' | 'failed' | 'authorized' | 'refunded' | 'settled';
  proveedor: ProveedorPago;
  nombre: string;
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
};

export async function crearIntentoCobro(input: {
  items: { productoId: string; quantity: number }[];
  ubicacion: string;
}): Promise<IntentoCobro> {
  const res = await fetch('/api/pagos/crear-intento', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo crear el link');
  return data as IntentoCobro;
}

export async function consultarIntento(pagoId: string): Promise<IntentoCobro> {
  const res = await fetch(`/api/pagos/intento/${encodeURIComponent(pagoId)}`, { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo leer el cobro');
  return data as IntentoCobro;
}

export async function cancelarIntento(pagoId: string) {
  const res = await fetch(`/api/pagos/intento/${encodeURIComponent(pagoId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accion: 'cancelar' }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo cancelar');
  pingLive();
}

export async function listarPagos(): Promise<PagoVista[]> {
  const res = await fetch('/api/pagos', { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? (data as PagoVista[]) : [];
}
