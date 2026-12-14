'use client';

import { useEffect, useState } from 'react';
import { onLiveRefresh } from '@/lib/refresh';
import { enviarArqueo, listarCierres, type ResultadoCierre } from './api';
import { declaradoArqueo, leerContado, type ArqueoCierre } from './calcular';

export function useArqueo() {
  const [contado, setContado] = useState('');
  const [resultado, setResultado] = useState<ResultadoCierre | null>(null);
  const [historial, setHistorial] = useState<ArqueoCierre[]>([]);
  const [error, setError] = useState('');

  const load = async () => setHistorial(await listarCierres());

  useEffect(() => onLiveRefresh(() => void load()), []);

  const guardar = async () => {
    const n = leerContado(contado);
    if (n == null) {
      setError('Escribe cuánto hay en caja');
      return;
    }
    try {
      const cierre = await enviarArqueo(declaradoArqueo(n));
      setResultado(cierre);
      setContado('');
      setError('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cerrar');
    }
  };

  return { contado, setContado, resultado, historial, error, guardar };
}
