'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { CodigosScreen } from '@/components/codigos/codigos-screen';

export default function CodigosPage() {
  return (
    <AppShell title="Códigos">
      <CodigosScreen />
    </AppShell>
  );
}
