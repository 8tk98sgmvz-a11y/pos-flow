import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { mensajeErrorApi } from '@/lib/db';
import { listarPagosCuenta } from '@/lib/services/server/pagos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const pagos = await listarPagosCuenta(cuentaId);
    return NextResponse.json(pagos);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/pagos') }, { status: 500 });
  }
}
