import { NextResponse } from 'next/server';
import { cuentaActual } from '@/lib/cuenta';
import { esProveedor } from '@/lib/services/pagos/contrato';
import { aplicarWebhook, resolverCuentaWebhook } from '@/lib/services/server/pagos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  if (!esProveedor(provider)) {
    return NextResponse.json({ error: 'Proveedor desconocido' }, { status: 404 });
  }
  if (request.headers.get('x-posflow-probe')) {
    return NextResponse.json({ error: 'Un aviso de prueba no se registra en la caja.' }, { status: 400 });
  }
  const raw = await request.text();
  const firma = request.headers.get('x-posflow-signature') || request.headers.get('signature') || '';
  const token = new URL(request.url).searchParams.get('token') || '';
  const sesion = await cuentaActual();
  const cuentaId = await resolverCuentaWebhook(provider, raw, token, sesion?.id || '');
  if (!cuentaId) {
    return NextResponse.json({ error: 'No se pudo identificar la empresa de este aviso' }, { status: 401 });
  }
  try {
    const resultado = await aplicarWebhook(cuentaId, provider, raw, firma);
    return NextResponse.json(resultado);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Webhook rechazado';
    const status = mensaje.toLowerCase().includes('firma') ? 401 : 400;
    return NextResponse.json({ error: mensaje }, { status });
  }
}
