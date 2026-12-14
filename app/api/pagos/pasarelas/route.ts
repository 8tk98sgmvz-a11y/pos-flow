import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { esProveedor, type ModoPasarela } from '@/lib/services/pagos/contrato';
import { origenPublico } from '@/lib/services/pagos/origen';
import { guardarPasarelaCuenta, listarPasarelasCuenta } from '@/lib/services/server/pagos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function modoDe(raw: unknown): ModoPasarela | null {
  if (raw === 'manual' || raw === 'sandbox' || raw === 'produccion') return raw;
  return null;
}

export async function GET(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  return NextResponse.json(await listarPasarelasCuenta(cuentaId, origenPublico(request.headers)));
}

export async function PUT(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const body = await request.json().catch(() => ({}));
  const proveedor = String(body.proveedor || '');
  const modo = modoDe(body.modo);
  if (!esProveedor(proveedor) || !modo) {
    return NextResponse.json({ error: 'Proveedor o modo inválido' }, { status: 400 });
  }
  const comisionPct = Number(body.comisionPct);
  if (!Number.isFinite(comisionPct) || comisionPct < 0 || comisionPct > 100) {
    return NextResponse.json({ error: 'La comisión tiene que estar entre 0 y 100' }, { status: 400 });
  }
  try {
    const pasarela = await guardarPasarelaCuenta(cuentaId, {
      proveedor,
      modo,
      activo: Boolean(body.activo),
      shopId: String(body.shopId || '').slice(0, 120),
      publicKey: String(body.publicKey || '').slice(0, 240),
      secreto: body.secreto == null ? '' : String(body.secreto).slice(0, 500),
      comisionPct,
      cuentaBanco: String(body.cuentaBanco || '').slice(0, 160),
      llaveRsa: body.llaveRsa == null ? undefined : String(body.llaveRsa).slice(0, 4000),
    }, origenPublico(request.headers));
    return NextResponse.json(pasarela);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo guardar';
    return NextResponse.json({ error: mensaje }, { status: 400 });
  }
}
