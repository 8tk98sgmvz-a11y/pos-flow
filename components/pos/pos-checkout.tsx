import { Button } from '@/components/ui';
import { PosCheckoutFields } from './pos-checkout-fields';
import type { PosCheckoutProps } from './pos-checkout-props';
import { PosTotals } from './pos-totals';

export function PosCheckout(p: PosCheckoutProps) {
  const faltaNombre = p.pidePagador && !p.pagador.trim();

  return (
    <div>
      <PosTotals total={p.total} />
      {p.metodoPago === 'Tarjeta' && p.desglose && !p.divisionUi?.activo ? (
        <div className="mt-3 rounded-xl border border-[#D0D5DD] bg-white px-3 py-2.5 text-[13px]">
          <div className="flex justify-between text-[#616161]">
            <span>Bruto cobrado</span>
            <span className="tabular-nums text-[#1A1A1A]">S/ {p.desglose.montoBruto.toFixed(2)}</span>
          </div>
          <div className="mt-1 flex justify-between text-[#616161]">
            <span>
              Comisión {p.desglose.comisionPct}% · {p.desglose.nombre}
            </span>
            <span className="tabular-nums">− S/ {p.desglose.comisionMonto.toFixed(2)}</span>
          </div>
          <div className="mt-1.5 flex justify-between border-t border-[#EAECF0] pt-1.5 font-semibold text-[#1A1A1A]">
            <span>{p.desglose.modo === 'manual' ? 'Neto a liquidar' : 'Neto al confirmar la pasarela'}</span>
            <span className="tabular-nums">S/ {p.desglose.montoNeto.toFixed(2)}</span>
          </div>
          {p.desglose.modo !== 'manual' ? (
            <p className="mt-1.5 text-[12px] leading-4 text-[#616161]">Entra a caja cuando la pasarela liquide el neto.</p>
          ) : null}
        </div>
      ) : null}
      <PosCheckoutFields {...p} />
      <Button
        variant="primary"
        className="mt-4 h-14 w-full rounded-xl text-[16px] font-semibold tracking-[-0.02em]"
        onClick={p.onCobrar}
        disabled={p.vacio || p.efectivoCorto || faltaNombre || p.bloqueado}
      >
        {p.efectivoCorto ? 'Falta efectivo' : p.textoCobrar || 'Cobrar'}
      </Button>
      {p.showReprint ? (
        <Button variant="ghost" className="mt-2 h-9 w-full text-xs" onClick={p.onReprint}>
          Reimprimir
        </Button>
      ) : null}
    </div>
  );
}
