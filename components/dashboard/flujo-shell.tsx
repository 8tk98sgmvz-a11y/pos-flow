import type { ReactNode } from 'react';
import { AppShell } from './dashboard-shell';

export function FlujoShell({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <AppShell title="Flujo de Caja" action={action}>
      {children}
    </AppShell>
  );
}
