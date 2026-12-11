'use client';

import { GlassPillGroup, Input } from '@/components/ui';
import { usePreferencias } from '@/lib/ajustes/use-preferencias';
import type { CriterioCuadre } from '@/lib/ajustes/preferencias';
import { AjusteFila } from './ajuste-fila';
import { AjustePanel } from './ajuste-panel';
import { AjusteSwitch } from './ajuste-switch';

export function AjusteCuadre() {
  const { p, poner } = usePreferencias();

  return (
    <AjustePanel titulo="Caja y cuadre" ayuda="Reglas del arqueo y de la diferencia que el día acepta.">
      <AjusteFila titulo="Criterio" ayuda="Exacto compara al centavo. Margen acepta una diferencia.">
        <GlassPillGroup
          label="Criterio de cuadre"
          value={p.criterio}
          onChange={(criterio) => poner({ criterio: criterio as CriterioCuadre })}
          options={[{ id: 'exacto', label: 'Exacto' }, { id: 'margen', label: 'Margen' }]}
        />
      </AjusteFila>
      {p.criterio === 'margen' && (
        <AjusteFila titulo="Margen" ayuda="Soles de diferencia que el cuadre todavía acepta.">
          <Input
            type="number"
            min="0"
            step="0.01"
            value={p.tolerancia}
            onChange={(e) => poner({ tolerancia: e.target.value })}
            className="h-9 w-28"
          />
        </AjusteFila>
      )}
      <AjusteFila titulo="Arqueo obligatorio" ayuda="Hay que contar la caja antes de cerrar el día.">
        <AjusteSwitch label="Arqueo obligatorio" checked={p.arqueoObligatorio} onChange={(v) => poner({ arqueoObligatorio: v })} />
      </AjusteFila>
      <AjusteFila titulo="Separar digital" ayuda="Efectivo y Yape, Plin o tarjeta se cuadran aparte.">
        <AjusteSwitch label="Separar digital" checked={p.separarDigital} onChange={(v) => poner({ separarDigital: v })} />
      </AjusteFila>
    </AjustePanel>
  );
}
