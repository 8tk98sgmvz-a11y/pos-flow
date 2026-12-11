import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all(
      'SELECT * FROM transferencias WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
      [cuentaId]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const origen = String(body.origen || '').trim();
    const destino = String(body.destino || '').trim();
    if (!origen || !destino) {
      return NextResponse.json({ ok: false, error: 'Origen y destino obligatorios' }, { status: 400 });
    }
    if (origen.toLowerCase() === destino.toLowerCase()) {
      return NextResponse.json({ ok: false, error: 'Origen y destino deben ser distintos' }, { status: 400 });
    }
    const id = body.id || `tr-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    await run(
      `INSERT INTO transferencias
        (id, "createdAt", origen, destino, sku, codigo, cantidad, nota, estado, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        createdAt,
        origen,
        destino,
        String(body.sku || '').trim(),
        String(body.codigo || '').trim(),
        Math.max(1, Number(body.cantidad || 1)),
        String(body.nota || '').trim(),
        String(body.estado || 'COMPLETADA'),
        cuentaId,
      ]
    );
    return NextResponse.json(
      await get('SELECT * FROM transferencias WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
