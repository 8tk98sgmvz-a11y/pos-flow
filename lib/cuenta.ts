import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { claveValida, hashClave, normalizarCorreo } from '@/lib/clave';
import { get, run } from '@/lib/db';

export const COOKIE_SESION = 'retailos_sesion';
const CUENTA_INICIAL = 'cuenta-inicial';

export function opcionesCookie(maxAge = 60 * 60 * 24 * 30) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    secure: process.env.NODE_ENV === 'production',
  };
}

export type CuentaSesion = { id: string; correo: string; nombre: string };

export async function cuentaActual(): Promise<CuentaSesion | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESION)?.value;
  if (!token) return null;
  const row = await get<CuentaSesion>(
    `SELECT c.id, c.correo, c.nombre
     FROM sesiones s
     JOIN cuentas c ON c.id = s."cuentaId"
     WHERE s.token = ?`,
    [token]
  );
  return row ?? null;
}

export async function exigirCuentaId(): Promise<string | NextResponse> {
  const cuenta = await cuentaActual();
  if (!cuenta) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  return cuenta.id;
}

export async function abrirSesion(cuentaId: string) {
  const token = randomBytes(32).toString('hex');
  await run('INSERT INTO sesiones (token, "cuentaId", "createdAt") VALUES (?, ?, ?)', [
    token,
    cuentaId,
    new Date().toISOString(),
  ]);
  return token;
}

export async function cerrarSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESION)?.value;
  if (token) await run('DELETE FROM sesiones WHERE token = ?', [token]);
}

export function validarAlta(correoRaw: unknown, claveRaw: unknown) {
  const correo = normalizarCorreo(correoRaw);
  const clave = String(claveRaw || '');
  if (correo.length < 3) return { error: 'Escribe un correo o usuario' };
  if (clave.length < 4) return { error: 'La contraseña debe tener al menos 4 caracteres' };
  return { correo, clave };
}

export async function crearCuenta(correo: string, clave: string) {
  const ya = await get('SELECT id FROM cuentas WHERE correo = ?', [correo]);
  if (ya) return { error: 'Esa cuenta ya existe' as const };
  const id = `cta-${Date.now()}-${randomBytes(4).toString('hex')}`;
  await run(
    `INSERT INTO cuentas (id, correo, clave, nombre, ruc, whatsapp, yape, "createdAt")
     VALUES (?, ?, ?, '', '', '', '', ?)`,
    [id, correo, hashClave(clave), new Date().toISOString()]
  );
  return { id };
}

export async function buscarCuenta(correo: string, clave: string) {
  const row = await get<{ id: string; clave: string; nombre: string }>(
    'SELECT id, clave, nombre FROM cuentas WHERE correo = ?',
    [correo]
  );
  if (!row || !claveValida(clave, row.clave)) return null;
  return { id: row.id, nombre: row.nombre || '' };
}

export { CUENTA_INICIAL, normalizarCorreo };
