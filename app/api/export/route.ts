import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import * as XLSX from 'xlsx';
import { exigirCuentaId } from '@/lib/cuenta';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const ventas = await all('SELECT * FROM ventas WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
    const arqueos = await all('SELECT * FROM arqueos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);

    const wb = XLSX.utils.book_new();

    if (ventas.length > 0) {
      const wsVentas = XLSX.utils.json_to_sheet(ventas);
      XLSX.utils.book_append_sheet(wb, wsVentas, 'Ventas');
    }

    if (arqueos.length > 0) {
      const wsArqueos = XLSX.utils.json_to_sheet(arqueos);
      XLSX.utils.book_append_sheet(wb, wsArqueos, 'Arqueos');
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="retailos-export.xlsx"',
      },
    });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/export') }, { status: 500 });
  }
}
