'use client';

import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { useFlujo } from '@/lib/flujo/use-flujo';
import { FLUJO_RUTAS } from '@/lib/flujo/rutas';
import { fechaFlujo } from '@/lib/flujo/fecha';
import { ETIQUETA_ESTADO, NOMBRES_PASARELA } from '@/lib/services/pagos';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

const PENDIENTE = new Set(['pending', 'authorized', 'paid']);

export function FlujoPasarelaPantalla({ modo }: { modo: 'liquidar' | 'comisiones' }) {
  const { loading, pagos, pasarelas, cuadreCuentas } = useFlujo();
  const filas =
    modo === 'liquidar'
      ? pagos.filter((p) => PENDIENTE.has(p.estado))
      : pagos.filter((p) => p.estado !== 'failed' && p.estado !== 'refunded' && p.comisionMonto > 0);
  const titulo = modo === 'liquidar' ? 'Por liquidar' : 'Comisiones';
  const total =
    modo === 'liquidar'
      ? cuadreCuentas?.POR_LIQUIDAR?.ledger ?? pasarelas.porLiquidarNeto
      : pasarelas.comisiones;

  return (
    <FlujoShell title={titulo}>
      <div className="mx-auto w-full max-w-3xl">
        <FastBackLink href={FLUJO_RUTAS.hub}>← Flujo de Caja</FastBackLink>
        <div className="mt-4 rounded-2xl border border-[#E3E3E3] bg-white p-4">
          <p className="text-[12px] text-[#616161]">{titulo}</p>
          <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#1A1A1A]">{soles(total)}</p>
          <p className="mt-2 text-[12px] text-[#616161]">
            {modo === 'liquidar'
              ? `Libro de la pasarela · lista ${soles(pasarelas.porLiquidarNeto)} · bruto ${soles(pasarelas.porLiquidarBruto)}`
              : 'Suma de comisiones de cobros no fallidos'}
          </p>
          {modo === 'liquidar' && filas.length === 0 && Number(total) !== 0 ? (
            <p className="mt-2 text-[12px] text-[#8A6A00]">
              El libro tiene saldo por liquidar y no hay cobros abiertos en la lista.
            </p>
          ) : null}
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
          {filas.length === 0 && !loading ? (
            <p className="px-4 py-4 text-[13px] text-[#616161]">
              {modo === 'liquidar' ? 'No hay cobros pendientes de liquidar.' : 'No hay comisiones registradas.'}
            </p>
          ) : null}
          {filas.map((pago) => (
            <div key={pago.id} className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] px-4 py-3 first:border-t-0">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-[#1A1A1A]">
                  {NOMBRES_PASARELA[pago.proveedor]} · {ETIQUETA_ESTADO[pago.estado]}
                </p>
                <p className="mt-0.5 text-[12px] text-[#616161]">{fechaFlujo(pago.createdAt)}</p>
              </div>
              <p className="shrink-0 text-[14px] font-semibold tabular-nums text-[#1A1A1A]">
                {soles(modo === 'liquidar' ? pago.montoNeto : pago.comisionMonto)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </FlujoShell>
  );
}
