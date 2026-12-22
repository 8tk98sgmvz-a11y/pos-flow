import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, get, transaction } from '@/lib/db';
import { registrarAuditoria } from '@/lib/services/server/auditoria';
import { transferirUnidadTx } from '@/lib/services/server/inventario';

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
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/transferencias') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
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
    const sku = String(body.sku || '').trim();
    const codigo = String(body.codigo || '').trim();
    const cantidad = Math.max(1, Number(body.cantidad || 1));
    const nota = String(body.nota || '').trim();

    await transaction(async (tx) => {
      await transferirUnidadTx(tx, {
        cuentaId,
        origen,
        destino,
        sku,
        codigo,
        cantidad,
        transferId: id,
        nota,
      });
      await tx.run(
        `INSERT INTO transferencias
          (id, "createdAt", origen, destino, sku, codigo, cantidad, nota, estado, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, createdAt, origen, destino, sku, codigo, cantidad, nota, 'COMPLETADA', cuentaId]
      );
      await registrarAuditoria(tx, {
        cuentaId,
        usuario,
        accion: 'TRANSFERIR',
        entidad: 'transferencia',
        entidadId: id,
        detalle: `${origen} → ${destino} · ${sku || codigo} ×${cantidad}`,
      });
    });

    return NextResponse.json(
      await get('SELECT * FROM transferencias WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/transferencias') }, { status: 500 });
  }
}
