'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { ReposicionScreen } from '@/components/inventario/reposicion-screen';

export default function ReposicionPage() {
  return (
    <AppShell title="Reposición">
      <ReposicionScreen />
    </AppShell>
  );
}
