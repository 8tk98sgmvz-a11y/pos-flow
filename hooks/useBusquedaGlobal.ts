'use client';

import { useCallback, useEffect, useState } from 'react';
import { buscarGlobal, type BusquedaHit } from '@/lib/services/busqueda';

export function useBusquedaGlobal(q: string) {
  const [hits, setHits] = useState<BusquedaHit[]>([]);
  const [loading, setLoading] = useState(false);

  const run = useCallback(async (term: string) => {
    const s = term.trim();
    if (s.length < 1) {
      setHits([]);
      return;
    }
    setLoading(true);
    try {
      setHits(await buscarGlobal(s));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void run(q), 180);
    return () => clearTimeout(t);
  }, [q, run]);

  return { hits, loading };
}
