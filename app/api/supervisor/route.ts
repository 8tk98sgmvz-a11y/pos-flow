import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { mensajeErrorApi } from '@/lib/db';
import { claveSupervisorValida, guardarClaveSupervisor, supervisorActiva } from '@/lib/services/server/supervisor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    return NextResponse.json({ activa: await supervisorActiva(cuentaId) });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/supervisor') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json().catch(() => ({}));
    const accion = String(body.accion || '');
    const clave = String(body.clave || '');
    if (accion === 'validar') {
      const ok = await claveSupervisorValida(cuentaId, clave);
      if (!ok) return NextResponse.json({ error: 'Clave incorrecta' }, { status: 403 });
      return NextResponse.json({ ok: true });
    }
    await guardarClaveSupervisor(cuentaId, clave, String(body.actual || ''));
    return NextResponse.json({ ok: true });
  } catch (e) {
    const mensaje = mensajeErrorApi(e, '/api/supervisor') || 'No se pudo guardar la clave';
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}
