'use client';

import { useEffect, useState } from 'react';
import { onLiveRefresh } from '@/lib/refresh';
import { enviarArqueo, leerSistema, listarCierres } from './api';
import {
  debeMostrarSistema,
  declaradoArqueo,
  diferenciaArqueo,
  leerContado,
  type ArqueoCierre,
} from './calcular';

export function useArqueo() {
  const [sistema, setSistema] = useState(0);
  const [ultimo, setUltimo] = useState<ArqueoCierre | null>(null);
  const [mostrar, setMostrar] = useState(false);
  const [contado, setContado] = useState('');

  const load = async () => {
    const [arqueos, sistemaNuevo] = await Promise.all([listarCierres(), leerSistema()]);
    const last = arqueos[0] || null;
    setUltimo(last);
    setSistema(sistemaNuevo);
    if (debeMostrarSistema(last)) setMostrar(true);
  };

  useEffect(() => onLiveRefresh(() => void load()), []);

  const guardar = async () => {
    const n = leerContado(contado);
    if (n == null) {
      alert('Escribe cuánto hay en caja');
      return;
    }

    await enviarArqueo({
      declarado: declaradoArqueo(n),
      sistema,
      diferencia: diferenciaArqueo(n, sistema),
    });

    setContado('');
    await load();
  };

  return { sistema, ultimo, mostrar, setMostrar, contado, setContado, guardar };
}
