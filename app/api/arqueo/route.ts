import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all('SELECT * FROM arqueos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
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
    const { declarado, sistema, diferencia } = body;

    const id = `arq-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await run(
      `INSERT INTO arqueos (id, "createdAt", declarado, sistema, diferencia, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, createdAt, Number(declarado || 0), Number(sistema || 0), Number(diferencia || 0), cuentaId]
    );

    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
