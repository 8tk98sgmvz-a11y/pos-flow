import type { ReactNode } from 'react';
import { AppShell } from './dashboard-shell';

export function CxpShell({ children }: { children: ReactNode }) {
  return <AppShell title="Deudas a proveedores">{children}</AppShell>;
}
