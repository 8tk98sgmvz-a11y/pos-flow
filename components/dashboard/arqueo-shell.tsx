import type { ReactNode } from 'react';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { FLUJO_RUTAS } from '@/lib/flujo/rutas';
import { AppShell } from './dashboard-shell';

export function ArqueoShell({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Arqueo">
      <div className="mx-auto w-full max-w-3xl">
        <FastBackLink href={FLUJO_RUTAS.hub}>← Flujo de Caja</FastBackLink>
        <div className="mt-4">{children}</div>
      </div>
    </AppShell>
  );
}
