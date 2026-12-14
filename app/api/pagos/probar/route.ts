import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { esProveedor, type ModoPasarela } from '@/lib/services/pagos/contrato';
import { probarConexion } from '@/lib/services/server/pagos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function modoDe(raw: unknown): ModoPasarela | undefined {
  if (raw === 'manual' || raw === 'sandbox' || raw === 'produccion') return raw;
  return undefined;
}

export async function POST(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const body = await request.json().catch(() => ({}));
  const proveedor = String(body.proveedor || '');
  if (!esProveedor(proveedor)) {
    return NextResponse.json({ error: 'Proveedor inválido' }, { status: 400 });
  }
  if (body.accion === 'webhook') {
    return NextResponse.json(
      { error: 'La prueba de webhook no registra cobros. Pega la URL en el panel de la pasarela.' },
      { status: 400 }
    );
  }
  try {
    const resultado = await probarConexion(cuentaId, {
      proveedor,
      modo: modoDe(body.modo),
      shopId: body.shopId == null ? undefined : String(body.shopId),
      publicKey: body.publicKey == null ? undefined : String(body.publicKey),
      secreto: body.secreto == null ? undefined : String(body.secreto),
    });
    return NextResponse.json(resultado);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'La prueba falló';
    const causa = mensaje.includes('Timeout') || mensaje.includes('timeout') ? 'La pasarela no respondió a tiempo.' : mensaje;
    return NextResponse.json({ error: causa }, { status: 400 });
  }
}
