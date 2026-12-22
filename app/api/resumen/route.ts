import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { get } from '@/lib/db';
import { isolateAsync } from '@/lib/isolate';
import { diaNegocio, money } from '@/lib/money';
import { cifrasInicio } from '@/lib/services/server/ledger';

export const dynamic = 'force-dynamic';

const LIMA = `CASE
  WHEN "createdAt" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN "createdAt"
  WHEN "createdAt" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[ T]'
  THEN to_char((replace("createdAt", ' ', 'T'))::timestamptz AT TIME ZONE 'America/Lima', 'YYYY-MM-DD')
  ELSE NULL
END`;

type Extra = {
  cxc_n?: number | string;
  cxp_total?: number | string;
  cxp_n?: number | string;
  arqueo_declarado?: number | string | null;
  arqueo_diferencia?: number | string | null;
};

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const day = diaNegocio();
    const libro = await cifrasInicio(cuentaId);
    const row = await isolateAsync(null, () =>
      get<Extra>(
        `SELECT
           (SELECT COUNT(*) FROM cuentas_por_cobrar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxc_n,
           (SELECT COALESCE(SUM(monto), 0) FROM cuentas_por_pagar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxp_total,
           (SELECT COUNT(*) FROM cuentas_por_pagar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxp_n,
           (SELECT declarado FROM arqueos WHERE "cuentaId" = ? AND ${LIMA} = ? ORDER BY "createdAt" DESC LIMIT 1) AS arqueo_declarado,
           (SELECT diferencia FROM arqueos WHERE "cuentaId" = ? AND ${LIMA} = ? ORDER BY "createdAt" DESC LIMIT 1) AS arqueo_diferencia`,
        [cuentaId, cuentaId, cuentaId, cuentaId, day, cuentaId, day]
      )
    );

    const arqueoHoy =
      row && row.arqueo_declarado != null
        ? {
            declarado: Number(row.arqueo_declarado || 0),
            diferencia: Number(row.arqueo_diferencia || 0),
          }
        : null;

    return NextResponse.json({
      cajon: libro.cajon,
      efectivoEnCaja: libro.efectivoEnCaja,
      billeterasLiquidadas: libro.billeterasLiquidadas,
      liquidadoPasarela: libro.liquidadoPasarela,
      porLiquidarPasarela: libro.porLiquidarPasarela,
      digitalHoy: libro.digitalHoy,
      sistema: libro.cajon,
      ventasHoy: libro.ventasHoy,
      ventasMontoHoy: libro.ventasMontoHoy,
      entradasHoy: libro.entradasHoy,
      salidasHoy: libro.salidasHoy,
      saldoDisponible: libro.saldoDisponible,
      porCobrarFiado: libro.porCobrarFiado,
      fiadosHoy: libro.fiadosHoy,
      arqueoHoy,
      cxcTotal: libro.cxcTotal,
      cxcN: Number(row?.cxc_n || 0),
      cxpTotal: money(Number(row?.cxp_total || 0)),
      cxpN: Number(row?.cxp_n || 0),
    });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/resumen') }, { status: 500 });
  }
}
