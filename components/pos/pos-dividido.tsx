import type { PosCheckoutProps } from './pos-checkout-props';
import { metodosDivision } from '@/lib/pos/partes';

type Ui = NonNullable<PosCheckoutProps['divisionUi']>;

export function PosDividido({ ui }: { ui: Ui }) {
  return (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        onClick={ui.onToggle}
        className="h-11 w-full rounded-xl border border-[#1A1A1A] bg-[#1A1A1A] text-[13px] font-semibold text-white"
      >
        {ui.activo ? 'Un solo método' : 'Dividir pago'}
      </button>
      {ui.activo ? (
        <div className="space-y-2 rounded-2xl border border-[#E3E3E3] bg-[#F6F6F7] p-3">
          <p className="text-[12px] leading-4 text-[#616161]">
            El vuelto sale solo del efectivo. Yape y Plin entran a caja. La tarjeta queda por liquidar.
          </p>
          {ui.filas.map((fila, i) => (
            <div key={i} className="flex items-center gap-2">
              <select
                value={fila.metodo}
                onChange={(e) => ui.onFila(i, { metodo: e.target.value })}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#E3E3E3] bg-white px-2 text-[13px]"
              >
                {metodosDivision().map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <input
                inputMode="decimal"
                value={fila.monto}
                onChange={(e) => ui.onFila(i, { monto: e.target.value })}
                className="h-11 w-24 rounded-xl border border-[#E3E3E3] bg-white px-2 text-right text-[14px] tabular-nums"
                aria-label="Monto"
              />
              {ui.filas.length > 1 ? (
                <button type="button" className="h-11 px-2 text-[12px] text-[#616161]" onClick={() => ui.onQuitar(i)}>
                  Quitar
                </button>
              ) : null}
            </div>
          ))}
          <div className="flex items-center gap-2">
            <select
              value={ui.cierre}
              onChange={(e) => ui.onCierre(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#E3E3E3] bg-white px-2 text-[13px]"
            >
              {metodosDivision().map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <span className="w-24 text-right text-[14px] font-semibold tabular-nums text-[#1A1A1A]">
              S/ {ui.resto.toFixed(2)}
            </span>
          </div>
          <div className="flex gap-2">
            <button type="button" className="h-10 rounded-xl bg-white px-3 text-[12px] font-medium" onClick={ui.onAgregar}>
              + método
            </button>
            {ui.error ? <p className="self-center text-[12px] text-[#8A6A00]">{ui.error}</p> : null}
          </div>
          {ui.comision ? (
            <p className="text-[12px] tabular-nums text-[#616161]">
              Comisión {ui.comision.comisionPct}% · S/ {ui.comision.comisionMonto.toFixed(2)} · por liquidar S/{' '}
              {ui.comision.montoNeto.toFixed(2)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
