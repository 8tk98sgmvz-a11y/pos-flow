'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { EtiquetasScreen } from '@/components/etiquetas/EtiquetasScreen';

export default function EtiquetasPage() {
  return (
    <AppShell title="Etiquetas">
      <EtiquetasScreen />
    </AppShell>
  );
}
