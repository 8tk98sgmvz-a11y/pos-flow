'use client';

import { useEffect, useMemo, useState } from 'react';
import { listarCaja, type MovimientoCaja } from '@/lib/caja';
import { onLive } from '@/lib/live';
import { cuadrarVentas } from '@/lib/money';
import { leerPendientes } from '@/lib/optimistic';
import { listarVentas } from '@/lib/ledger';
import { filtrarPorFecha, filtrarVentas } from './filtrar';
import { mezclarPendientes } from './mezclar';
import { subtituloFlujo } from './subtitulo';
import type { FiltroFlujo, VentaFlujo } from './tipos';

export function useFlujo() {
  const [ventas, setVentas] = useState<VentaFlujo[]>([]);
  const [caja, setCaja] = useState<MovimientoCaja[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [filtro, setFiltro] = useState<FiltroFlujo>('hoy');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  useEffect(() => {
    let seq = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cargar = async () => {
      const id = ++seq;
      const [api, movimientos] = await Promise.all([listarVentas(), listarCaja()]);
      if (id !== seq) return;
      setVentas(api);
      setCaja(movimientos);
      setLoading(false);
    };
    const schedule = () => {
      if (leerPendientes().length) setTick((n) => n + 1);
      clearTimeout(timer);
      timer = setTimeout(() => void cargar(), 80);
    };
    void cargar();
    const stop = onLive(schedule);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  const conPendientes = useMemo(
    () => mezclarPendientes(ventas, leerPendientes()),
    [ventas, tick]
  );
  const filtradas = useMemo(
    () => filtrarVentas(conPendientes, filtro, desde, hasta),
    [conPendientes, filtro, desde, hasta]
  );
  const totales = useMemo(() => cuadrarVentas(filtradas), [filtradas]);
  const cajaFiltrada = useMemo(
    () => filtrarPorFecha(caja, filtro, desde, hasta),
    [caja, filtro, desde, hasta]
  );

  return {
    loading,
    filtro,
    setFiltro,
    desde,
    setDesde,
    hasta,
    setHasta,
    filtradas,
    cajaFiltrada,
    todas: conPendientes,
    cajaTodas: caja,
    totales,
    subtitulo: subtituloFlujo(loading, totales.movimientos, totales.cobradas, totales.fiadosN),
  };
}
