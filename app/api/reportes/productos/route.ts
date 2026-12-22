import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const fromItems = await all<{ unidades: number; total: number; costo: number; margen: number }>(
      `SELECT
         nombre as producto,
         SUM(quantity) as unidades,
         SUM(precio * quantity) as total,
         SUM(costo * quantity) as costo,
         SUM((precio - costo) * quantity) as margen
       FROM venta_items
       WHERE "cuentaId" = ?
       GROUP BY nombre
       ORDER BY total DESC`,
      [cuentaId]
    );

    if (fromItems.length > 0) {
      return NextResponse.json(
        fromItems.map((r) => ({
          ...r,
          unidades: Number(r.unidades || 0),
          total: Number(r.total || 0),
          costo: Number(r.costo || 0),
          margen: Number(r.margen || 0),
        }))
      );
    }

    const rows = await all(
      `SELECT
         descripcion as producto,
         1 as unidades,
         SUM("montoTotal") as total,
         SUM(COALESCE("costoTotal", 0)) as costo,
         SUM("montoTotal" - COALESCE("costoTotal", 0)) as margen
       FROM ventas
       WHERE "cuentaId" = ? AND descripcion IS NOT NULL AND descripcion != '' AND upper(canal) != 'FIADO'
       GROUP BY descripcion
       ORDER BY total DESC`,
      [cuentaId]
    );

    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/reportes/productos') }, { status: 500 });
  }
}
