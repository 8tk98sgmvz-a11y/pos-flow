'use client';

import type { ComponentType } from 'react';
import { AjusteApariencia } from '@/components/ajustes/ajuste-apariencia';
import { AjusteCuadre } from '@/components/ajustes/ajuste-cuadre';
import { AjusteCuentas } from '@/components/ajustes/ajuste-cuentas';
import { AjusteNegocio } from '@/components/ajustes/ajuste-negocio';
import { AjustePasarela } from '@/components/ajustes/ajuste-pasarela';
import { SettingsCuenta } from './SettingsCuenta';
import { SettingsEquipoPanel, SettingsUbicacionesPanel } from './SettingsExtraPanels';
import type { SettingsSectionId } from './settings-sections';

const PANELS: Record<SettingsSectionId, ComponentType> = {
  negocio: AjusteNegocio,
  cuentas: AjusteCuentas,
  pasarelas: AjustePasarela,
  equipo: SettingsEquipoPanel,
  ubicaciones: SettingsUbicacionesPanel,
  caja: AjusteCuadre,
  apariencia: AjusteApariencia,
  cuenta: SettingsCuenta,
};

export function SettingsPanel({ id }: { id: SettingsSectionId }) {
  const View = PANELS[id];
  return <View />;
}
