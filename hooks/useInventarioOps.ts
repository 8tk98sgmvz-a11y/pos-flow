'use client';

import { useCallback, useState } from 'react';
import { crearTransferencia, listarTransferencias } from '@/lib/services/inventario';

export function useInventarioOps() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const transferir = useCallback(
    async (input: {
      origen: string;
      destino: string;
      sku?: string;
      codigo?: string;
      cantidad?: number;
      nota?: string;
    }) => {
      setBusy(true);
      setError('');
      try {
        return await crearTransferencia(input);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Error al transferir';
        setError(msg);
        throw e;
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const listar = useCallback(async () => listarTransferencias(), []);

  return { busy, error, transferir, listar };
}
