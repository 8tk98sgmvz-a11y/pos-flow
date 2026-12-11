import { Suspense } from 'react';
import { PosScreen } from '@/components/pos/pos-screen';

export default function PosPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted">Cargando POS…</div>}>
      <PosScreen />
    </Suspense>
  );
}
