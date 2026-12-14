import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { origenPublico } from '@/lib/services/pagos/origen';
import { crearIntentoCobro } from '@/lib/services/server/cobro';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const body = await request.json().catch(() => ({}));
  const items = Array.isArray(body.items) ? body.items : [];
  try {
    const intento = await crearIntentoCobro(cuentaId, origenPublico(request.headers), {
      items,
      ubicacion: body.ubicacion,
    });
    return NextResponse.json(intento);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo crear el cobro';
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}
