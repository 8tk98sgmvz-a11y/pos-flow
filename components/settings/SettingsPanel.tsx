'use client';

import type { ComponentType } from 'react';
import { AjusteApariencia } from '@/components/ajustes/ajuste-apariencia';
import { AjusteCuadre } from '@/components/ajustes/ajuste-cuadre';
import { AjusteCuentas } from '@/components/ajustes/ajuste-cuentas';
import { AjusteInventario } from '@/components/ajustes/ajuste-inventario';
import { AjusteNegocio } from '@/components/ajustes/ajuste-negocio';
import { AjustePasarela } from '@/components/ajustes/ajuste-pasarela';
import { SettingsCuenta } from './SettingsCuenta';
import {
  SettingsEquipoPanel,
  SettingsEtiquetasPanel,
  SettingsFacturacionPanel,
  SettingsMercadosPanel,
  SettingsNotificacionesPanel,
} from './SettingsExtraPanels';
import { SettingsFinanzas } from './SettingsFinanzas';
import type { SettingsSectionId } from './settings-sections';

const PANELS: Record<SettingsSectionId, ComponentType> = {
  negocio: AjusteNegocio,
  cuentas: AjusteCuentas,
  equipo: SettingsEquipoPanel,
  inventario: AjusteInventario,
  pasarelas: AjustePasarela,
  etiquetas: SettingsEtiquetasPanel,
  mercados: SettingsMercadosPanel,
  notificaciones: SettingsNotificacionesPanel,
  caja: AjusteCuadre,
  finanzas: SettingsFinanzas,
  facturacion: SettingsFacturacionPanel,
  apariencia: AjusteApariencia,
  cuenta: SettingsCuenta,
};

export function SettingsPanel({ id }: { id: SettingsSectionId }) {
  const View = PANELS[id];
  return <View />;
}
