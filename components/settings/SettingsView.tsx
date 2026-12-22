'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { resolverSeccion, SETTINGS_SECTIONS, type SettingsSectionId } from './settings-sections';
import { SettingsHeader } from './SettingsHeader';
import { SettingsMenu } from './SettingsMenu';
import { SettingsPanel } from './SettingsPanel';

export function SettingsView() {
  const search = useSearchParams();
  const router = useRouter();
  const seccion = resolverSeccion(search.get('seccion'));
  const meta = SETTINGS_SECTIONS.find((s) => s.id === seccion);

  const abrir = (id: SettingsSectionId | null) => {
    router.replace(id ? `/ajustes?seccion=${id}` : '/ajustes', { scroll: false });
  };

  return (
    <div className={`mx-auto flex h-full w-full min-w-0 flex-col overflow-x-hidden ${seccion === 'pasarelas' ? 'max-w-4xl' : 'max-w-xl'}`}>
      <SettingsHeader titulo={meta?.label || 'Ajustes'} onBack={seccion ? () => abrir(null) : undefined} />
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pb-24">
        {seccion ? <SettingsPanel id={seccion} /> : <SettingsMenu onOpen={abrir} />}
      </div>
    </div>
  );
}
