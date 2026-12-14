import { NextResponse } from 'next/server';
import { avisoCobroPublico, leerCobroPublico } from '@/lib/services/server/cobro';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const cobro = await leerCobroPublico(token);
  if (!cobro) return NextResponse.json({ error: 'Cobro no encontrado' }, { status: 404 });
  return NextResponse.json(cobro);
}

export async function POST(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const raw = await request.text();
  const firma = request.headers.get('x-posflow-signature') || request.headers.get('signature') || '';
  try {
    const resultado = await avisoCobroPublico(token, raw, firma);
    return NextResponse.json(resultado);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Aviso rechazado';
    const status = mensaje.toLowerCase().includes('firma') ? 401 : 400;
    return NextResponse.json({ error: mensaje }, { status });
  }
}
