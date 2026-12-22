import { NextResponse } from 'next/server';
import {
  abrirSesion,
  buscarCuenta,
  cerrarSesion,
  COOKIE_SESION,
  cuentaActual,
  opcionesCookie,
} from '@/lib/cuenta';
import { normalizarCorreo } from '@/lib/clave';
import { mensajeErrorApi } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuenta = await cuentaActual();
    if (!cuenta) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
    return NextResponse.json({ correo: cuenta.correo, nombre: cuenta.nombre });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/sesion') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const correo = normalizarCorreo(body.correo);
    const clave = String(body.clave || '');
    if (!correo || !clave) {
      return NextResponse.json({ error: 'Escribe tu correo y una contraseña' }, { status: 400 });
    }
    const cuenta = await buscarCuenta(correo, clave);
    if (!cuenta) {
      return NextResponse.json({ error: 'Correo o contraseña incorrectos' }, { status: 401 });
    }
    const token = await abrirSesion(cuenta.id);
    const res = NextResponse.json({ ok: true, nombre: cuenta.nombre });
    res.cookies.set(COOKIE_SESION, token, opcionesCookie());
    return res;
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/sesion') }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await cerrarSesion();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_SESION, '', opcionesCookie(0));
    return res;
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/sesion') }, { status: 500 });
  }
}
