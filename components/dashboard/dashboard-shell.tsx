'use client';

import type { ReactNode } from 'react';
import { ResponsiveShell } from '@/components/shell/ResponsiveShell';

export function AppShell({
  title,
  action,
  children,
  fill = false,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  fill?: boolean;
}) {
  return (
    <ResponsiveShell title={title} action={action} fill={fill}>
      {children}
    </ResponsiveShell>
  );
}

export function DashboardShell({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <AppShell title="Inicio" action={action}>
      {children}
    </AppShell>
  );
}
