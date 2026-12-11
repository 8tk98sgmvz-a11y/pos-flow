'use client';

import { Input } from '@/components/ui';
import { usePreferencias } from '@/lib/ajustes/use-preferencias';
import { AjusteFila } from './ajuste-fila';
import { AjustePanel } from './ajuste-panel';
import { AjusteSwitch } from './ajuste-switch';

const campo = 'h-9 w-32 sm:w-40';

export function AjustePasarela() {
  const { p, poner } = usePreferencias();

  return (
    <AjustePanel titulo="Pasarelas de pago" ayuda="Izipay para tarjeta. Yape/Plin viven en Negocio.">
      <AjusteFila titulo="Izipay" ayuda="Activa cobro con tarjeta.">
        <AjusteSwitch label="Izipay" checked={p.izipay} onChange={(izipay) => poner({ izipay })} />
      </AjusteFila>
      <AjusteFila titulo="Código de comercio" ayuda="Código que te entregó Izipay.">
        <Input value={p.izipayCodigo} onChange={(e) => poner({ izipayCodigo: e.target.value })} className={campo} placeholder="Opcional" />
      </AjusteFila>
      <AjusteFila titulo="Comisión %" ayuda="Se usa en el margen real al cobrar con tarjeta.">
        <Input
          type="number"
          min="0"
          step="0.1"
          value={p.izipayComision}
          onChange={(e) => poner({ izipayComision: e.target.value })}
          className={campo}
        />
      </AjusteFila>
    </AjustePanel>
  );
}
