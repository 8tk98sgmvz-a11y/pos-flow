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
  const [motivo, setMotivo] = useState('');
  const [bloqueado, setBloqueado] = useState(false);

  const load = async () => setHistorial(await listarCierres());

  useEffect(() => onLiveRefresh(() => void load()), []);

  const guardar = async () => {
    const n = leerContado(contado);
    if (n == null) {
      setError('Escribe cuánto hay en caja');
      return;
    }
    try {
      const cierre = await enviarArqueo(declaradoArqueo(n), motivo);
      setResultado(cierre);
      setContado('');
      setMotivo('');
      setBloqueado(false);
      setError('');
      await load();
    } catch (e) {
      const cierre = e && typeof e === 'object' && 'cierre' in e ? (e as { cierre?: ResultadoCierre }).cierre : undefined;
      if (cierre) {
        setResultado(cierre);
        setBloqueado(true);
      }
      setError(e instanceof Error ? e.message : 'No se pudo cerrar');
    }
  };

  return { contado, setContado, resultado, historial, error, guardar, motivo, setMotivo, bloqueado };
}
