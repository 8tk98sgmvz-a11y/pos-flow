import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all(
      'SELECT * FROM descuentos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
      [cuentaId]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/descuentos') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const nombre = String(body.nombre || '').trim();
    if (!nombre) {
      return NextResponse.json({ ok: false, error: 'Nombre obligatorio' }, { status: 400 });
    }
    const tipo = String(body.tipo || 'PCT').toUpperCase() === 'FIJO' ? 'FIJO' : 'PCT';
    const valor = Math.max(0, Number(body.valor || 0));
    const id = body.id || `dsc-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    await run(
      `INSERT INTO descuentos
        (id, "createdAt", nombre, tipo, valor, activo, nota, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        createdAt,
        nombre,
        tipo,
        valor,
        body.activo === false || body.activo === 0 ? 0 : 1,
        String(body.nota || '').trim(),
        cuentaId,
      ]
    );
    return NextResponse.json(
      await get('SELECT * FROM descuentos WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/descuentos') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });
    const activo = body.activo === false || body.activo === 0 ? 0 : 1;
    await run(`UPDATE descuentos SET activo = ? WHERE id = ? AND "cuentaId" = ?`, [
      activo,
      id,
      cuentaId,
    ]);
    return NextResponse.json(
      await get('SELECT * FROM descuentos WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/descuentos') }, { status: 500 });
  }
}
