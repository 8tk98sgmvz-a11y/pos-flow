'use client';

import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';
import { UbicacionSelect } from '@/components/shell/UbicacionSelect';

export function SettingsEquipoPanel() {
  return (
    <AjustePanel titulo="Equipo y roles" ayuda="Acceso ligado a la cuenta autenticada.">
      <AjusteFila titulo="Propietario" ayuda="Cuenta principal de la tienda">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <p className="border-t border-[#E3E3E3] px-4 py-3 text-[12px] text-[#616161]">
        Roles adicionales se gestionan desde Cuenta y sesión. Inventario, pedidos y POS están en la
        navegación principal.
      </p>
    </AjustePanel>
  );
}

export function SettingsUbicacionesPanel() {
  return (
    <AjustePanel
      titulo="Ubicaciones"
      ayuda="Tienda y almacén. El mismo selector alimenta TopBar, POS e inventario."
    >
      <div className="border-t border-[#E3E3E3] px-4 py-4">
        <p className="mb-2 text-[12px] text-[#616161]">Ubicación activa</p>
        <UbicacionSelect />
      </div>
      <p className="border-t border-[#E3E3E3] px-4 py-3 text-[12px] text-[#616161]">
        Transferencias y escaneo de inventario viven en Productos, no aquí.
      </p>
    </AjustePanel>
  );
}
