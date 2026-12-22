'use client';

import { CuentasSheet } from '@/components/cuentas/CuentasSheet';
import type { MovimientoVoz } from '@/lib/flujo/interpretar-voz';
import { MovimientoForm } from './MovimientoForm';

export function MovimientoSheet({
  onCerrar,
  onListo,
  voz,
}: {
  onCerrar: () => void;
  onListo: () => void;
  voz?: MovimientoVoz | null;
}) {
  return (
    <CuentasSheet titulo="Movimiento" sub="Monto · tipo · cuenta" onCerrar={onCerrar}>
      <MovimientoForm
        key={voz?.texto || 'manual'}
        voz={voz}
        onListo={() => {
          onListo();
          onCerrar();
        }}
      />
    </CuentasSheet>
  );
}
