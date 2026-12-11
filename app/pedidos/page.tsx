'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { PedidosScreen } from '@/components/pedidos/PedidosScreen';

export default function PedidosPage() {
  return (
    <AppShell title="Pedidos">
      <PedidosScreen />
    </AppShell>
  );
}
