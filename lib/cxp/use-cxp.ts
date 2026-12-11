'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CuentaPorPagar } from '@/lib/cxp';
import { ordenarCuentas } from '@/lib/cuentas/ordenar';
import { onLiveRefresh } from '@/lib/refresh';
import { listarPorPagarAbiertas } from './api';
import { cxpAbiertas, filtrarCxp, totalCxp } from './filtrar';
import { sonarCobro } from '@/lib/sonido';
import { pagarCuenta } from './pagar';

export function useCxp() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<CuentaPorPagar[]>([]);

  const cargar = async () => {
    setRows(await listarPorPagarAbiertas());
  };

  useEffect(() => onLiveRefresh(() => void cargar()), []);

  const pagar = async (r: CuentaPorPagar) => {
    if (await pagarCuenta(r)) {
      sonarCobro();
      await cargar();
    }
  };

  const abiertas = useMemo(() => cxpAbiertas(rows), [rows]);
  const filtradas = useMemo(
    () => ordenarCuentas(filtrarCxp(rows, abiertas, q)),
    [rows, abiertas, q]
  );
  const total = useMemo(() => totalCxp(abiertas), [abiertas]);

  return { q, setQ, total, abiertas, filtradas, cargar, pagar };
}
