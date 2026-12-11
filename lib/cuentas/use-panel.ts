'use client';

import { useState } from 'react';
import { useSaldos } from './use-saldos';
import type { LadoCuenta } from './tag';

export function useCuentaPanel<T extends { id: string; monto: number }>(
  lado: LadoCuenta,
  rows: T[],
  cargar: () => Promise<void>
) {
  const [sel, setSel] = useState<T | null>(null);
  const [tick, setTick] = useState(0);
  const { saldos, abonados, total } = useSaldos(lado, rows, tick);
  const listo = () => {
    setTick((n) => n + 1);
    void cargar();
  };
  return { sel, setSel, saldos, abonados, total, listo, tick };
}
