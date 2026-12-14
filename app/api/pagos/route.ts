import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { listarPagosCuenta } from '@/lib/services/server/pagos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const pagos = await listarPagosCuenta(cuentaId);
  return NextResponse.json(pagos);
}
