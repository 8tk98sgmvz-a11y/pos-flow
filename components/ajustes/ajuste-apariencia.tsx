'use client';

import { GlassPillGroup } from '@/components/ui';
import { BotonInstalar, useAppStandalone } from '@/components/pwa/boton-instalar';
import { usePreferencias } from '@/lib/ajustes/use-preferencias';
import type { NivelCristal } from '@/lib/ajustes/preferencias';
import { AjusteFila } from './ajuste-fila';
import { AjustePanel } from './ajuste-panel';
import { AjusteSwitch } from './ajuste-switch';

export function AjusteApariencia() {
  const { p, poner } = usePreferencias();
  const standalone = useAppStandalone();

  return (
    <AjustePanel titulo="Apariencia y sistema" ayuda="Modo oscuro, cristal, contraste y sonido.">
      <AjusteFila titulo="Modo oscuro" ayuda="Todo el sistema en negro, con acento menta.">
        <AjusteSwitch label="Modo oscuro" checked={p.modoOscuro} onChange={(v) => poner({ modoOscuro: v })} />
      </AjusteFila>
      <AjusteFila titulo="Cristal" ayuda="Más bajo = más transparente.">
        <GlassPillGroup
          label="Nivel de cristal"
          value={p.cristal}
          onChange={(cristal) => poner({ cristal: cristal as NivelCristal })}
          options={[
            { id: 'bajo', label: 'Bajo' },
            { id: 'medio', label: 'Medio' },
            { id: 'alto', label: 'Alto' },
          ]}
        />
      </AjusteFila>
      <AjusteFila titulo="Alto contraste" ayuda="Menos transparencia si el sistema lo pide.">
        <AjusteSwitch label="Alto contraste" checked={p.altoContraste} onChange={(v) => poner({ altoContraste: v })} />
      </AjusteFila>
      <AjusteFila titulo="Sonido" ayuda="Tick del selector de fechas.">
        <AjusteSwitch label="Sonido" checked={p.sonido} onChange={(v) => poner({ sonido: v })} />
      </AjusteFila>
      {standalone ? null : (
        <AjusteFila titulo="Instalar app" ayuda="Ábrela a pantalla completa en el teléfono.">
          <BotonInstalar />
        </AjusteFila>
      )}
      <AjusteFila titulo="Versión" ayuda="POS Flow">
        <span className="text-[13px] text-muted">1.0.0</span>
      </AjusteFila>
    </AjustePanel>
  );
}
