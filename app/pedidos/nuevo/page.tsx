'use client';

import { AppShell } from '@/components/dashboard/dashboard-shell';
import { PedidoNuevoScreen } from '@/components/pedidos/PedidoNuevoScreen';

export default function PedidoNuevoPage() {
  return (
    <AppShell title="Crear pedido">
      <PedidoNuevoScreen />
    </AppShell>
  );
}
