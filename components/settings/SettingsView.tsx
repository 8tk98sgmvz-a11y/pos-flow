'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SETTINGS_SECTIONS, type SettingsSectionId } from './settings-sections';
import { SettingsHeader } from './SettingsHeader';
import { SettingsMenu } from './SettingsMenu';
import { SettingsPanel } from './SettingsPanel';

function esSeccion(id: string | null): id is SettingsSectionId {
  return !!id && SETTINGS_SECTIONS.some((s) => s.id === id);
}

export function SettingsView() {
  const search = useSearchParams();
  const [seccion, setSeccion] = useState<SettingsSectionId | null>(null);
  const meta = SETTINGS_SECTIONS.find((s) => s.id === seccion);

  useEffect(() => {
    const q = search.get('seccion');
    if (esSeccion(q)) setSeccion(q);
  }, [search]);

  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col">
      <SettingsHeader
        titulo={meta?.label || 'Ajustes'}
        onBack={seccion ? () => setSeccion(null) : undefined}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
        {seccion ? <SettingsPanel id={seccion} /> : <SettingsMenu onOpen={setSeccion} />}
      </div>
    </div>
  );
}
