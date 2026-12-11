import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

export function normalizarCorreo(value: unknown) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function hashClave(clave: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(clave, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function claveValida(clave: string, stored: string) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const next = scryptSync(clave, salt, 32);
  const prev = Buffer.from(hash, 'hex');
  if (next.length !== prev.length) return false;
  return timingSafeEqual(next, prev);
}
