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
      'SELECT * FROM etiquetas WHERE "cuentaId" = ? ORDER BY usos DESC, nombre ASC',
      [cuentaId]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/etiquetas') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const nombre = String(body.nombre || '').trim();
    if (!nombre) return NextResponse.json({ error: 'Falta nombre' }, { status: 400 });

    const existente = await get(
      'SELECT * FROM etiquetas WHERE "cuentaId" = ? AND lower(nombre) = lower(?)',
      [cuentaId, nombre]
    );
    if (existente) return NextResponse.json(existente);

    const id = `tag-${Date.now()}`;
    const createdAt = new Date().toISOString();
    await run(
      `INSERT INTO etiquetas (id, "createdAt", nombre, usos, "cuentaId") VALUES (?, ?, ?, 0, ?)`,
      [id, createdAt, nombre, cuentaId]
    );
    return NextResponse.json(
      await get('SELECT * FROM etiquetas WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/etiquetas') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const nombres: string[] = Array.isArray(body.nombres) ? body.nombres : [];
    for (const raw of nombres) {
      const nombre = String(raw || '').trim();
      if (!nombre) continue;
      const row = await get(
        'SELECT * FROM etiquetas WHERE "cuentaId" = ? AND lower(nombre) = lower(?)',
        [cuentaId, nombre]
      );
      if (row) {
        await run(`UPDATE etiquetas SET usos = usos + 1 WHERE id = ? AND "cuentaId" = ?`, [
          row.id,
          cuentaId,
        ]);
      } else {
        await run(
          `INSERT INTO etiquetas (id, "createdAt", nombre, usos, "cuentaId") VALUES (?, ?, ?, 1, ?)`,
          [`tag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, new Date().toISOString(), nombre, cuentaId]
        );
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/etiquetas') }, { status: 500 });
  }
}
