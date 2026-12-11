'use client';

import { useEffect, useState } from 'react';
import { leerPendientes } from '@/lib/optimistic';
import { emptyResumen, suscribirResumen, type Resumen } from '@/lib/resumen-client';
import { TITULO_APP, tituloCentro } from './titulo';

/** Datos de Inicio. La sesión la valida GuardaCuenta (sin doble fetch que blanquee). */
export function useCentro() {
  const [data, setData] = useState<Resumen>(emptyResumen);

  useEffect(() => suscribirResumen(setData, leerPendientes), []);

  useEffect(() => {
    document.title = tituloCentro(data);
    return () => {
      document.title = TITULO_APP;
    };
  }, [data.ventasHoy, data.arqueoHoy, data.cxcN]);

  return data;
}
