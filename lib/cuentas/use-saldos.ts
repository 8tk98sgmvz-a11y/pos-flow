'use client';

import { useEffect, useMemo, useState } from 'react';
import { money } from '@/lib/money';
import { mapaSaldos } from './saldo';
import type { LadoCuenta } from './tag';

export function useSaldos(
  lado: LadoCuenta,
  rows: { id: string; monto: number }[],
  tick = 0
) {
  const [saldos, setSaldos] = useState<Record<string, number>>({});
  const [abonados, setAbonados] = useState<Record<string, number>>({});
  const ids = useMemo(() => rows.map((r) => r.id).join(','), [rows]);

  useEffect(() => {
    if (!rows.length) {
      setSaldos({});
      setAbonados({});
      return;
    }
    const montos = Object.fromEntries(rows.map((r) => [r.id, Number(r.monto || 0)]));
    void mapaSaldos(
      lado,
      rows.map((r) => r.id),
      montos
    ).then((m) => {
      const next: Record<string, number> = {};
      const paid: Record<string, number> = {};
      for (const id of Object.keys(m)) {
        next[id] = m[id].saldo;
        paid[id] = money((montos[id] || 0) - m[id].saldo);
      }
      setSaldos(next);
      setAbonados(paid);
    });
  }, [lado, ids, tick, rows]);

  const total = rows.reduce((a, r) => a + (saldos[r.id] ?? Number(r.monto || 0)), 0);
  return { saldos, abonados, total };
}
