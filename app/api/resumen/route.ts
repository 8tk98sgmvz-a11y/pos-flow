import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get } from '@/lib/db';
import { isolateAsync } from '@/lib/isolate';
import { diaNegocio, leerPartes, money } from '@/lib/money';

export const dynamic = 'force-dynamic';

const LIMA = `CASE
  WHEN "createdAt" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T'
  THEN to_char(("createdAt")::timestamptz AT TIME ZONE 'America/Lima', 'YYYY-MM-DD')
  ELSE NULL
END`;

type Fila = {
  efectivo?: number | string;
  digital?: number | string;
  liquidado?: number | string;
  cobradas?: number | string;
  ventas_monto?: number | string;
  fiados_n?: number | string;
  ingresos?: number | string;
  ingresos_all?: number | string;
  gastos_efectivo?: number | string;
  gastos_all?: number | string;
  cxc_total?: number | string;
  cxc_n?: number | string;
  cxp_total?: number | string;
  cxp_n?: number | string;
  arqueo_declarado?: number | string | null;
  arqueo_diferencia?: number | string | null;
};

export async function GET() {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;
  const day = diaNegocio();
  const cuenta = cuentaId;
  const row = await isolateAsync(null, () =>
    get<Fila>(
      `SELECT
         (SELECT COALESCE(SUM("montoTotal") FILTER (
            WHERE upper(COALESCE(canal, 'EFECTIVO')) NOT IN ('YAPE', 'TARJETA', 'PLIN', 'FIADO')
              AND upper(COALESCE(estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO')
          ), 0)
          FROM ventas WHERE "cuentaId" = ? AND ${LIMA} = ?) AS efectivo,
         (SELECT COALESCE(SUM("montoTotal") FILTER (
            WHERE upper(canal) IN ('YAPE', 'PLIN')
              AND upper(COALESCE(estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO')
          ), 0)
          FROM ventas WHERE "cuentaId" = ? AND ${LIMA} = ?) AS digital,
         (SELECT COALESCE(SUM("montoNeto") FILTER (WHERE estado = 'settled'), 0)
          FROM pagos WHERE "cuentaId" = ? AND ${LIMA} = ?) AS liquidado,
         (SELECT COUNT(*) FILTER (WHERE upper(COALESCE(canal, '')) <> 'FIADO' AND upper(COALESCE(estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO', 'DEVOLUCION', 'CAMBIO'))
          FROM ventas WHERE "cuentaId" = ? AND ${LIMA} = ?) AS cobradas,
         (SELECT COALESCE(SUM("montoTotal") FILTER (WHERE upper(COALESCE(canal, '')) <> 'FIADO' AND upper(COALESCE(estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO')), 0)
          FROM ventas WHERE "cuentaId" = ? AND ${LIMA} = ?) AS ventas_monto,
         (SELECT COUNT(*) FILTER (WHERE upper(canal) = 'FIADO')
          FROM ventas WHERE "cuentaId" = ? AND ${LIMA} = ?) AS fiados_n,
         (SELECT COALESCE(SUM(monto), 0) FROM ingresos
          WHERE "cuentaId" = ? AND ${LIMA} = ? AND upper(COALESCE(canal, 'EFECTIVO')) = 'EFECTIVO') AS ingresos,
         (SELECT COALESCE(SUM(monto), 0) FROM ingresos
          WHERE "cuentaId" = ? AND ${LIMA} = ?) AS ingresos_all,
         (SELECT COALESCE(SUM(monto), 0) FROM gastos
          WHERE "cuentaId" = ? AND ${LIMA} = ? AND upper(COALESCE(canal, 'EFECTIVO')) = 'EFECTIVO') AS gastos_efectivo,
         (SELECT COALESCE(SUM(monto), 0) FROM gastos
          WHERE "cuentaId" = ? AND ${LIMA} = ?) AS gastos_all,
         (SELECT COALESCE(SUM(monto), 0) FROM cuentas_por_cobrar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxc_total,
         (SELECT COUNT(*) FROM cuentas_por_cobrar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxc_n,
         (SELECT COALESCE(SUM(monto), 0) FROM cuentas_por_pagar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxp_total,
         (SELECT COUNT(*) FROM cuentas_por_pagar WHERE "cuentaId" = ? AND estado = 'ABIERTA') AS cxp_n,
         (SELECT declarado FROM arqueos WHERE "cuentaId" = ? AND ${LIMA} = ? ORDER BY "createdAt" DESC LIMIT 1) AS arqueo_declarado,
         (SELECT diferencia FROM arqueos WHERE "cuentaId" = ? AND ${LIMA} = ? ORDER BY "createdAt" DESC LIMIT 1) AS arqueo_diferencia`,
      [
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta, day,
        cuenta,
        cuenta,
        cuenta,
        cuenta,
        cuenta, day,
        cuenta, day,
      ]
    )
  );

  const mixtos = await all<{ montoTotal?: number | string; partes?: string }>(
    `SELECT "montoTotal", partes FROM ventas
     WHERE "cuentaId" = ? AND upper(COALESCE(canal, '')) = 'MIXTO'
       AND upper(COALESCE(estado, '')) NOT IN ('ANULADA', 'ESPERA_PAGO', 'CAMBIO')
       AND ${LIMA} = ?`,
    [cuenta, day]
  );
  let efectivo = Number(row?.efectivo || 0);
  let digitalAjuste = Number(row?.digital || 0);
  for (const mixto of mixtos) {
    const total = Number(mixto.montoTotal || 0);
    efectivo -= total;
    for (const parte of leerPartes(mixto.partes, 'MIXTO', total)) {
      if (parte.canal === 'EFECTIVO') efectivo += parte.monto;
      else if (parte.canal === 'YAPE' || parte.canal === 'PLIN') digitalAjuste += parte.monto;
    }
  }
  const ingresos = Number(row?.ingresos || 0);
  const gastosEfectivo = Number(row?.gastos_efectivo || 0);
  const cajon = money(efectivo + ingresos - gastosEfectivo);
  const digitalHoy = money(digitalAjuste + Number(row?.liquidado || 0));
  const ventasMonto = money(Number(row?.ventas_monto || 0));
  const ingresosAll = money(Number(row?.ingresos_all || 0));
  const gastosAll = money(Number(row?.gastos_all || 0));
  const entradasHoy = money(ventasMonto + ingresosAll);
  const salidasHoy = gastosAll;
  const arqueoHoy =
    row && row.arqueo_declarado != null
      ? {
          declarado: Number(row.arqueo_declarado || 0),
          diferencia: Number(row.arqueo_diferencia || 0),
        }
      : null;

  return NextResponse.json({
    cajon,
    digitalHoy,
    sistema: cajon,
    ventasHoy: Number(row?.cobradas || 0),
    ventasMontoHoy: ventasMonto,
    entradasHoy,
    salidasHoy,
    saldoDisponible: money(cajon + digitalHoy),
    fiadosHoy: Number(row?.fiados_n || 0),
    arqueoHoy,
    cxcTotal: money(Number(row?.cxc_total || 0)),
    cxcN: Number(row?.cxc_n || 0),
    cxpTotal: money(Number(row?.cxp_total || 0)),
    cxpN: Number(row?.cxp_n || 0),
  });
}
