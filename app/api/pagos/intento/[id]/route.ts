import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { cancelarIntento, consultarIntento } from '@/lib/services/server/cobro';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const { id } = await ctx.params;
  try {
    return NextResponse.json(await consultarIntento(cuentaId, id));
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo leer el cobro';
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  if (body.accion !== 'cancelar') {
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 });
  }
  try {
    return NextResponse.json(await cancelarIntento(cuentaId, id));
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo cancelar';
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}
