'use client';

import { useCuentaPanel } from '@/lib/cuentas/use-panel';
import { etiquetaVence, fechaTope, totalVencido } from '@/lib/cuentas/vence';
import { fmtFiado } from '@/lib/fiados/formato';
import { useFiados } from '@/lib/fiados/use-fiados';
import { CuentasDetalle } from './CuentasDetalle';
import { CuentasPanel } from './CuentasPanel';
import { CuentasTarjeta } from './CuentasTarjeta';

export function CuentasCobrar({ onNueva }: { onNueva: () => void }) {
  const { filtradas, cargar } = useFiados();
  const { sel, setSel, saldos, abonados, total, listo } = useCuentaPanel('cxc', filtradas, cargar);
  const vencido = totalVencido(
    filtradas.map((r) => ({ id: r.id, monto: Number(r.monto || 0), fecha: fechaTope(r.createdAt) })),
    saldos
  );

  return (
    <>
      <CuentasPanel
        total={`S/ ${fmtFiado(total)}`}
        meta={`${filtradas.length} pendientes · S/ ${fmtFiado(vencido)} vencido`}
        vacio="Nadie debe."
        empty={!filtradas.length}
        onNueva={onNueva}
      >
        {filtradas.map((r) => {
          const saldo = saldos[r.id] ?? Number(r.monto || 0);
          const abonado = abonados[r.id] || 0;
          const v = etiquetaVence(fechaTope(r.createdAt));
          return (
            <CuentasTarjeta
              key={r.id}
              nombre={r.cliente}
              estado={v.texto}
              tono={v.tono}
              monto={`S/ ${fmtFiado(saldo)}`}
              abonado={abonado > 0 ? `Abonado S/ ${fmtFiado(abonado)}` : undefined}
              accion="Cobrar"
              onAbrir={() => setSel(r)}
              onAccion={() => setSel(r)}
            />
          );
        })}
      </CuentasPanel>
      {sel ? (
        <CuentasDetalle
          lado="cxc"
          id={sel.id}
          nombre={sel.cliente}
          montoOriginal={Number(sel.monto || 0)}
          onCerrar={() => setSel(null)}
          onListo={listo}
        />
      ) : null}
    </>
  );
}
