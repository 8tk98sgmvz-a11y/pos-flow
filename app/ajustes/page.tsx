'use client';

import { Suspense } from 'react';
import { ResponsiveShell } from '@/components/shell/ResponsiveShell';
import { SettingsView } from '@/components/settings/SettingsView';

export default function AjustesPage() {
  return (
    <ResponsiveShell title="Ajustes" fill>
      <Suspense fallback={<div className="text-[13px] text-[#616161]">Cargando ajustes…</div>}>
        <SettingsView />
      </Suspense>
    </ResponsiveShell>
  );
}
