import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, mensajeErrorApi } from '@/lib/db';
import { leerLibro } from '@/lib/services/server/ledger';
import { money } from '@/lib/money';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const url = new URL(request.url);
    const desde = url.searchParams.get('desde') || undefined;
    const hasta = url.searchParams.get('hasta') || undefined;
    const libro = await leerLibro(cuentaId, desde, hasta);
    const ref = url.searchParams.get('ref');
    if (!ref) return NextResponse.json(libro);
    const entry = await all<{
      id: string;
      fecha: string;
      descripcion: string;
      referencia: string;
      ambito: string;
    }>(
      `SELECT id, fecha, descripcion, referencia, ambito FROM journal_entries
       WHERE "cuentaId" = ? AND referencia = ?`,
      [cuentaId, ref]
    );
    const lineas = entry[0]
      ? await all<{ cuenta: string; debe: number; haber: number }>(
          `SELECT cuenta, debe, haber FROM journal_lines WHERE entry_id = ? AND "cuentaId" = ? ORDER BY id`,
          [entry[0].id, cuentaId]
        )
      : [];
    const debe = money(lineas.reduce((acc, l) => acc + Number(l.debe || 0), 0));
    const haber = money(lineas.reduce((acc, l) => acc + Number(l.haber || 0), 0));
    return NextResponse.json({
      ...libro,
      asiento: entry[0]
        ? { ...entry[0], lineas, debe, haber, balanceado: debe === haber && debe > 0 }
        : null,
    });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/ledger') }, { status: 500 });
  }
}
