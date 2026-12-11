'use client';

import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';
import { usePreferencias } from '@/lib/ajustes/use-preferencias';

export function SettingsFinanzas() {
  const { p } = usePreferencias();
  const comision = p.izipay ? `${p.izipayComision || '0'}%` : 'Sin pasarela';

  return (
    <AjustePanel
      titulo="Finanzas y margen real"
      ayuda="Fiados no son efectivo. Sin costo real no hay % engañoso."
    >
      <AjusteFila titulo="Flujo real" ayuda="Solo entradas cobradas menos salidas y retiros.">
        <span className="text-[13px] text-muted">reconcileLedger</span>
      </AjusteFila>
      <AjusteFila titulo="Margen neto" ayuda="ingreso − costo real − comisión.">
        <span className="text-[13px] text-muted">computeRealMargin</span>
      </AjusteFila>
      <AjusteFila titulo="Comisión Izipay" ayuda="Se descuenta al calcular margen cobrado.">
        <span className="text-[14px] text-foreground">{comision}</span>
      </AjusteFila>
      <AjusteFila titulo="Costo pendiente" ayuda="Si falta costo, el ítem se marca; no se inventa %.">
        <span className="text-[13px] text-muted">Obligatorio</span>
      </AjusteFila>
    </AjustePanel>
  );
}
