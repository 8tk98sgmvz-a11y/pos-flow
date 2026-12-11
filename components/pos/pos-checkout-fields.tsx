import { Input } from '@/components/ui';
import { PosEfectivoRecibido } from './pos-efectivo-recibido';
import { PosPaymentMethods } from './pos-payment-methods';
import type { PosCheckoutProps } from './pos-checkout-props';

export function PosCheckoutFields(p: PosCheckoutProps) {
  return (
    <>
      <PosPaymentMethods metodoPago={p.metodoPago} onMetodoPago={p.onMetodoPago} onFiado={p.onFiado} />
      {p.metodoPago === 'Efectivo' ? (
        <PosEfectivoRecibido
          recibido={p.recibido}
          onRecibido={p.onRecibido}
          total={p.total}
          efectivoCorto={p.efectivoCorto}
          rec={p.rec}
          vuelto={p.vuelto}
        />
      ) : null}
      {p.pidePagador ? (
        <div className="mt-3">
          <Input
            label="Nombre completo"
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
