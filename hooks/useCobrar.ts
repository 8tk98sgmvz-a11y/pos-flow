'use client';

import { useCallback, useState } from 'react';
import { anularVentaServicio, registrarVenta, type CobrarInput } from '@/lib/services/venta';

/** Hook compartido PC/App: cobrar y fiado pasan por el mismo servicio atómico. */
export function useCobrar() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const cobrar = useCallback(async (input: CobrarInput) => {
    setBusy(true);
    setError('');
    try {
      return await registrarVenta(input);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al cobrar';
      setError(msg);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);

  const anular = useCallback(async (id: string) => {
    setBusy(true);
    setError('');
    try {
      await anularVentaServicio(id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al anular';
      setError(msg);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, cobrar, anular };
}
