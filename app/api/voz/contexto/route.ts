import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { mensajeErrorApi } from '@/lib/db';
import { leerContextoVoz } from '@/lib/flujo/voz-contexto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const contexto = await leerContextoVoz(cuentaId);
    return NextResponse.json(contexto);
  } catch (error) {
    return NextResponse.json({ error: mensajeErrorApi(error, '/api/voz/contexto') }, { status: 500 });
  }
}
