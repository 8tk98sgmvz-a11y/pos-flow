import type { ReactNode } from 'react';
import { AppShell } from './dashboard-shell';

export function FlujoShell({
  action,
  children,
  title = 'Flujo de Caja',
}: {
  action?: ReactNode;
  children: ReactNode;
  title?: string;
}) {
  return (
    <AppShell title={title} action={action}>
      {children}
    </AppShell>
  );
}
