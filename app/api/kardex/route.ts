import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all } from '@/lib/db';
import { completarKardexVentas } from '@/lib/services/server/inventario';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    await completarKardexVentas(cuentaId);
    const sku = new URL(request.url).searchParams.get('sku')?.trim().toLowerCase() || '';
    const like = `%${sku}%`;
    const rows = await all(
      `SELECT m.id, m."createdAt", m.tipo, m.sku, m.codigo, m.cantidad, m.origen, m.destino, m."refId", m.nota,
              COALESCE(p.nombre, '') AS nombre
       FROM movimientos_inventario m
       LEFT JOIN productos p ON p."cuentaId" = m."cuentaId" AND lower(p.sku) = lower(m.sku)
       WHERE m."cuentaId" = ?
         AND (? = '' OR lower(m.sku) LIKE ? OR lower(COALESCE(p.nombre, '')) LIKE ? OR lower(m.codigo) LIKE ?)
       ORDER BY m."createdAt" DESC
       LIMIT 200`,
      [cuentaId, sku, like, like, like]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/kardex') }, { status: 500 });
  }
}
