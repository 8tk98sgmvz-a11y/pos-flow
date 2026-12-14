'use client';

import { useEffect, useState } from 'react';
import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';
import { UbicacionSelect } from '@/components/shell/UbicacionSelect';
import { supervisorActiva } from '@/lib/supervisor';

export function SettingsEquipoPanel() {
  const [activa, setActiva] = useState(false);
  const [clave, setClave] = useState('');
  const [actual, setActual] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    void supervisorActiva().then(setActiva);
  }, []);

  async function guardar() {
    const res = await fetch('/api/supervisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clave, actual }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAviso(data.error || 'No se pudo guardar');
      return;
    }
    setClave('');
    setActual('');
    setActiva(true);
    setAviso('Clave lista. Anular, editar precios y cerrar caja la van a pedir.');
  }

  return (
    <AjustePanel titulo="Equipo y roles" ayuda="La caja opera. La clave de supervisor cubre lo sensible.">
      <AjusteFila titulo="Propietario" ayuda="Puede configurar la clave">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <div className="space-y-2 border-t border-[#E3E3E3] px-4 py-4">
        <p className="text-[13px] text-[#616161]">
          {activa ? 'Hay una clave activa. Para cambiarla escribe la actual.' : 'Sin clave, esas acciones siguen abiertas.'}
        </p>
        {activa ? (
          <input
            type="password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder="Clave actual"
            className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px]"
          />
        ) : null}
        <input
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          placeholder="Nueva clave de supervisor"
          className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px]"
        />
        <button type="button" onClick={() => void guardar()} className="h-11 rounded-xl bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white">
          Guardar clave
        </button>
        {aviso ? <p className="text-[12px] text-[#616161]">{aviso}</p> : null}
      </div>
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
