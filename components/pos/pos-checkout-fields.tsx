import { Input } from '@/components/ui';
import { PosDividido } from './pos-dividido';
import { PosEfectivoRecibido } from './pos-efectivo-recibido';
import { PosPaymentMethods } from './pos-payment-methods';
import type { PosCheckoutProps } from './pos-checkout-props';

export function PosCheckoutFields(p: PosCheckoutProps) {
  const dividido = !!p.divisionUi?.activo;
  const efectivoVisible = dividido ? p.divisionUi!.efectivo > 0 : p.metodoPago === 'Efectivo';
  return (
    <>
      {p.divisionUi ? <PosDividido ui={p.divisionUi} /> : null}
      {dividido ? null : (
        <PosPaymentMethods metodoPago={p.metodoPago} onMetodoPago={p.onMetodoPago} onFiado={p.onFiado} />
      )}
      {efectivoVisible ? (
        <PosEfectivoRecibido
          recibido={p.recibido}
          onRecibido={p.onRecibido}
          total={dividido ? p.divisionUi!.efectivo : p.total}
          efectivoCorto={p.efectivoCorto}
          rec={p.rec}
          vuelto={p.vuelto}
        />
      ) : null}
      {p.pidePagador ? (
        <div className="mt-3">
          <Input
            label="Quién paga (opcional)"
            value={p.pagador}
            onChange={(e) => p.onPagador(e.target.value)}
            placeholder="Quién paga"
            autoComplete="name"
          />
        </div>
      ) : null}
    </>
  );
}
