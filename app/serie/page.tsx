import { Suspense } from 'react';
import { SerieInventarioScreen } from '@/components/inventario/serie-inventario-screen';

export default function SeriePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 py-6 text-[14px] text-muted">Cargando inventario…</div>
      }
    >
      <SerieInventarioScreen />
    </Suspense>
  );
}
