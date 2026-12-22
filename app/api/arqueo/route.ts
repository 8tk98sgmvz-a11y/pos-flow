import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, transaction } from '@/lib/db';
import { money } from '@/lib/money';
import { asentarArqueo, efectivoDelDiaLedger } from '@/lib/services/server/ledger';
import { exigirSupervisor } from '@/lib/services/server/supervisor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all('SELECT * FROM arqueos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/arqueo') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const deny = await exigirSupervisor(request, cuentaId);
    if (deny) return deny;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();
    const declarado = money(Number(body.declarado || 0));
    const sistema = await efectivoDelDiaLedger(cuentaId);
    const diferencia = money(declarado - sistema);
    const resultado = diferencia === 0 ? 'exacto' : diferencia > 0 ? 'sobrante' : 'faltante';
    const motivo = String(body.motivo || '').trim();
    if (diferencia !== 0 && motivo.length < 4) {
      return NextResponse.json(
        { ok: false, requiereMotivo: true, declarado, sistema, diferencia, resultado, error: 'Escribe el motivo del descuadre' },
        { status: 409 }
      );
    }

    const id = `arq-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await transaction(async (tx) => {
      await tx.run(
        `INSERT INTO arqueos (id, "createdAt", declarado, sistema, diferencia, motivo, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, createdAt, declarado, sistema, diferencia, motivo, cuentaId]
      );
      await asentarArqueo(tx, { cuentaId, usuario, id, createdAt, diferencia, motivo });
    });

    return NextResponse.json({ ok: true, id, declarado, sistema, diferencia, resultado, motivo });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/arqueo') }, { status: 500 });
  }
}
