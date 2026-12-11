'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { EscanearInventarioScreen } from '@/components/inventario/escanear-inventario-screen';

export default function EscanearInventarioPage() {
  return (
    <AppShell title="Escanear inventario">
      <EscanearInventarioScreen />
    </AppShell>
  );
}
