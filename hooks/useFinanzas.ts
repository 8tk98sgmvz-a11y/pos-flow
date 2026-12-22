'use client';

import { useCallback, useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { readPnlCache, resumenPnl, soles, type ResumenPnl } from '@/lib/pnl';

const EMPTY: ResumenPnl = {
  ventas: 0,
  costo: 0,
  utilidadBruta: 0,
  gastos: 0,
  utilidadNeta: 0,
  margen: 0,
  comisiones: 0,
};

export function useFinanzas() {
  const [data, setData] = useState<ResumenPnl>(() => readPnlCache() || EMPTY);

  const load = useCallback(async () => {
    setData(await resumenPnl());
  }, []);

  useEffect(() => {
    const cached = readPnlCache();
    if (cached) setData(cached);
    void load();
    return onLive(() => void load());
  }, [load]);

  return { ...data, reload: load, soles };
}
