'use client';

import type { ReactNode } from 'react';
import { AppTopBar } from '@/components/shell/app/AppTopBar';
import { PcTopBar } from '@/components/shell/pc/PcTopBar';

/**
 * Compat: renderiza ambos top bars aislados (App + PC).
 * Preferir ResponsiveShell / AppTopBar / PcTopBar directamente.
 */
export function AppHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <>
      <AppTopBar title={title} subtitle={subtitle} action={action} />
      <PcTopBar title={title} subtitle={subtitle} action={action} />
    </>
  );
}
