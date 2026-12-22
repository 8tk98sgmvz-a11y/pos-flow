import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const ids = await all<{ ventaId: string }>('SELECT "ventaId" FROM conciliacion_ids WHERE "cuentaId" = ?', [
      cuentaId,
    ]);
    const matches = await all('SELECT * FROM conciliacion_matches WHERE "cuentaId" = ?', [cuentaId]);
    return NextResponse.json({
      ids: ids.map((r) => r.ventaId),
      matches,
    });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/conciliacion') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : [];
    for (const id of ids) {
      await run(
        'INSERT INTO conciliacion_ids ("ventaId", "cuentaId") VALUES (?, ?) ON CONFLICT ("ventaId") DO NOTHING',
        [id, cuentaId]
      );
    }
    if (body.match && body.match.bancoRef && body.match.ventaId) {
      await run(
        `INSERT INTO conciliacion_matches ("bancoRef", "ventaId", monto, "cuentaId") VALUES (?, ?, ?, ?)
         ON CONFLICT ("bancoRef") DO UPDATE SET
           "ventaId" = EXCLUDED."ventaId",
           monto = EXCLUDED.monto
         WHERE conciliacion_matches."cuentaId" = EXCLUDED."cuentaId"`,
        [String(body.match.bancoRef), String(body.match.ventaId), Number(body.match.monto || 0), cuentaId]
      );
      await run(
        'INSERT INTO conciliacion_ids ("ventaId", "cuentaId") VALUES (?, ?) ON CONFLICT ("ventaId") DO NOTHING',
        [String(body.match.ventaId), cuentaId]
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/conciliacion') }, { status: 500 });
  }
}
