import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const row = await get<{ nombre?: string; ruc?: string; whatsapp?: string; yape?: string }>(
      'SELECT nombre, ruc, whatsapp, yape FROM cuentas WHERE id = ?',
      [cuentaId]
    );
    return NextResponse.json({
      nombre: row?.nombre || '',
      ruc: row?.ruc || '',
      whatsapp: row?.whatsapp || '',
      yape: row?.yape || '',
    });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/negocio') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const nombre = String(body.nombre || '').trim();
    const ruc = String(body.ruc || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const yape = String(body.yape || '').trim();
    await run('UPDATE cuentas SET nombre = ?, ruc = ?, whatsapp = ?, yape = ? WHERE id = ?', [
      nombre,
      ruc,
      whatsapp,
      yape,
      cuentaId,
    ]);
    return NextResponse.json({ nombre, ruc, whatsapp, yape });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/negocio') }, { status: 500 });
  }
}
