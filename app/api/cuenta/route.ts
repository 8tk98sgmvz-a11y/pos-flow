import { NextResponse } from 'next/server';
import { abrirSesion, COOKIE_SESION, crearCuenta, opcionesCookie, validarAlta } from '@/lib/cuenta';
import { mensajeErrorApi } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const alta = validarAlta(body.correo, body.clave);
    if ('error' in alta) return NextResponse.json({ error: alta.error }, { status: 400 });
    const creada = await crearCuenta(alta.correo, alta.clave);
    if ('error' in creada) return NextResponse.json({ error: creada.error }, { status: 409 });
    const token = await abrirSesion(creada.id);
    const res = NextResponse.json({ ok: true, nombre: '' });
    res.cookies.set(COOKIE_SESION, token, opcionesCookie());
    return res;
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/cuenta') }, { status: 500 });
  }
}
