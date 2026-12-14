'use client';

import { fmtCxp } from '@/lib/cxp/formato';
import { useCxp } from '@/lib/cxp/use-cxp';
import { useCuentaPanel } from '@/lib/cuentas/use-panel';
import { etiquetaVence, fechaTope, totalVencido } from '@/lib/cuentas/vence';
import { CuentasDetalle } from './CuentasDetalle';
import { CuentasPanel } from './CuentasPanel';
import { CuentasTarjeta } from './CuentasTarjeta';

export function CuentasPagar({ onNueva }: { onNueva: () => void }) {
  const { filtradas, cargar } = useCxp();
  const { sel, setSel, saldos, abonados, total, listo } = useCuentaPanel('cxp', filtradas, cargar);
  const vencido = totalVencido(
    filtradas.map((r) => ({
      id: r.id,
      monto: Number(r.monto || 0),
      fecha: r.fechaVencimiento || fechaTope(r.createdAt),
    })),
    saldos
  );

  return (
    <>
      <CuentasPanel
        total={`S/ ${fmtCxp(total)}`}
        meta={`${filtradas.length} pendientes · S/ ${fmtCxp(vencido)} vencido`}
        vacio="Sin deudas a proveedores."
        empty={!filtradas.length}
        onNueva={onNueva}
      >
        {filtradas.map((r) => {
          const saldo = saldos[r.id] ?? Number(r.monto || 0);
          const abonado = abonados[r.id] || 0;
          const v = etiquetaVence(r.fechaVencimiento || fechaTope(r.createdAt));
          return (
            <CuentasTarjeta
              key={r.id}
              nombre={r.proveedor}
              estado={v.texto}
              tono={v.tono}
              monto={`S/ ${fmtCxp(saldo)}`}
              abonado={abonado > 0 ? `Abonado S/ ${fmtCxp(abonado)}` : undefined}
              accion="Pagar"
              onAbrir={() => setSel(r)}
              onAccion={() => setSel(r)}
            />
          );
        })}
      </CuentasPanel>
      {sel ? (
        <CuentasDetalle
          lado="cxp"
          id={sel.id}
          nombre={sel.proveedor}
          montoOriginal={Number(sel.monto || 0)}
          onCerrar={() => setSel(null)}
          onListo={listo}
        />
      ) : null}
    </>
  );
}
