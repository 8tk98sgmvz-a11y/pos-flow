import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all('SELECT * FROM garantias WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/garantias') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = body.id || `gti-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    await run(
      `INSERT INTO garantias (id, codigo, sku, producto, dias, "createdAt", "cuentaId") VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(body.codigo || '').trim(),
        String(body.sku || '').trim(),
        String(body.producto || '').trim(),
        Number(body.dias || 30),
        createdAt,
        cuentaId,
      ]
    );
    return NextResponse.json(await get('SELECT * FROM garantias WHERE id = ? AND "cuentaId" = ?', [id, cuentaId]));
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/garantias') }, { status: 500 });
  }
}
