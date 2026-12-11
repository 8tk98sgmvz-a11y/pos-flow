'use client';

import { Suspense } from 'react';
import { CuentasVista } from '@/components/cuentas/CuentasVista';

export default function CuentasPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <CuentasVista />
    </Suspense>
  );
}
