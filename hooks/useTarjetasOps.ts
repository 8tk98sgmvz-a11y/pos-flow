'use client';

import { useCallback, useState } from 'react';
import {
  canjearTarjetaServicio,
  emitirTarjetaServicio,
  listarTarjetas,
  buscarTarjeta,
} from '@/lib/services/tarjetas';

export function useTarjetasOps() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const emitir = useCallback(async (input: { codigo: string; saldo: number; nota?: string }) => {
    setBusy(true);
    setError('');
    try {
      return await emitirTarjetaServicio(input);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al emitir';
      setError(msg);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);

  const canjear = useCallback(async (input: { codigo?: string; id?: string; monto: number }) => {
    setBusy(true);
    setError('');
    try {
      return await canjearTarjetaServicio(input);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al canjear';
      setError(msg);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, emitir, canjear, listar: listarTarjetas, buscar: buscarTarjeta };
}
