'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { KardexScreen } from '@/components/inventario/kardex-screen';

export default function KardexPage() {
  return (
    <AppShell title="Kardex">
      <KardexScreen />
    </AppShell>
  );
}
