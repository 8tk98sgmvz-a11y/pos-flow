import { Button } from '@/components/ui';
import { PosCheckoutFields } from './pos-checkout-fields';
import type { PosCheckoutProps } from './pos-checkout-props';
import { PosTotals } from './pos-totals';

export function PosCheckout(p: PosCheckoutProps) {
  const faltaNombre = p.pidePagador && !p.pagador.trim();

  return (
    <div>
      <PosTotals total={p.total} />
      <PosCheckoutFields {...p} />
      <Button
        variant="primary"
        className="mt-4 h-12 w-full text-[15px] font-semibold tracking-[-0.01em]"
        onClick={p.onCobrar}
        disabled={p.vacio || p.efectivoCorto || faltaNombre}
      >
        {p.efectivoCorto ? 'Falta efectivo' : 'Cobrar'}
      </Button>
      {p.showReprint ? (
        <Button variant="ghost" className="mt-2 h-9 w-full text-xs" onClick={p.onReprint}>
          Reimprimir
        </Button>
      ) : null}
    </div>
  );
}
