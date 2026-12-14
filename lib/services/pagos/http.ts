import { createHmac, timingSafeEqual } from 'crypto';

export function firmaIgual(esperado: string, recibido: string) {
  const a = Buffer.from(esperado);
  const b = Buffer.from(String(recibido || '').trim());
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function firmarBase64(secreto: string, raw: string) {
  return createHmac('sha256', secreto).update(raw).digest('base64');
}

export function textoErrorProveedor(status: number, raw: string) {
  const limpio = raw.replace(/\s+/g, ' ').slice(0, 180);
  if (status === 401 || status === 403) return 'La pasarela rechazó las credenciales.';
  return limpio ? `La pasarela respondió ${status}: ${limpio}` : `La pasarela respondió ${status}.`;
}

export async function pedirJson(url: string, init: RequestInit) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) });
  const raw = await res.text();
  return { status: res.status, ok: res.ok, raw };
}
