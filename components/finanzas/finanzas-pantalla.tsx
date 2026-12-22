import type { ReactNode } from 'react';
import { AppShell } from '@/components/dashboard/dashboard-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';

export function FinanzasPantalla({
  titulo,
  volverHref = '/flujo-de-caja/finanzas',
  children,
}: {
  titulo: string;
  volverHref?: string;
  children?: ReactNode;
}) {
  return (
    <AppShell title={titulo}>
      <div className="mx-auto w-full max-w-3xl">
        <FastBackLink href={volverHref}>← Volver</FastBackLink>
        {children ? <div className="mt-4">{children}</div> : null}
      </div>
    </AppShell>
  );
}
