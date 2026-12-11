'use client';

import { CuentasSheet } from '@/components/cuentas/CuentasSheet';
import { MovimientoForm } from './MovimientoForm';

export function MovimientoSheet({ onCerrar, onListo }: { onCerrar: () => void; onListo: () => void }) {
  return (
    <CuentasSheet titulo="Movimiento" sub="Monto · tipo · cuenta" onCerrar={onCerrar}>
      <MovimientoForm
        onListo={() => {
          onListo();
          onCerrar();
        }}
      />
    </CuentasSheet>
  );
}
