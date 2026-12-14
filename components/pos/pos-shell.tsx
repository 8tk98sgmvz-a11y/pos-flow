import type { ReactNode } from 'react';
import { PosWorldShell } from '@/components/shell/pos/PosWorldShell';
import { PosToast } from './pos-toast';

/** Mundo POS (Shopify POS) — separado del shell Admin. */
export function PosShell({
  toast,
  action,
  children,
}: {
  toast: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PosWorldShell action={action} toast={<PosToast message={toast} />}>
      {children}
    </PosWorldShell>
  );
}
