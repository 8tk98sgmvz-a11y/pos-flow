'use client';

import { useEffect, useMemo, useState } from 'react';
import { listarCaja, type MovimientoCaja } from '@/lib/caja';
import { onLive } from '@/lib/live';
import { money, cuadrarVentas } from '@/lib/money';
import { listarPagos, resumenPasarelas, type PagoVista } from '@/lib/services/pagos';
import { leerPendientes } from '@/lib/optimistic';
import { listarVentas } from '@/lib/ledger';
import { filtrarPorFecha, filtrarVentas } from './filtrar';
import { mezclarPendientes } from './mezclar';
import { subtituloFlujo } from './subtitulo';
import type { FiltroFlujo, VentaFlujo } from './tipos';

export function useFlujo() {
  const [ventas, setVentas] = useState<VentaFlujo[]>([]);
  const [caja, setCaja] = useState<MovimientoCaja[]>([]);
  const [pagos, setPagos] = useState<PagoVista[]>([]);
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
      const [api, movimientos, cobros] = await Promise.all([listarVentas(), listarCaja(), listarPagos()]);
      if (id !== seq) return;
      setVentas(api);
      setCaja(movimientos);
      setPagos(cobros);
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
  const pagosFiltrados = useMemo(
    () => filtrarPorFecha(pagos, filtro, desde, hasta),
    [pagos, filtro, desde, hasta]
  );
  const pasarelas = useMemo(() => {
    const base = resumenPasarelas(pagosFiltrados);
    const cubiertos = new Set(pagosFiltrados.map((p) => p.ventaId).filter(Boolean));
    let tarjetaBruto = 0;
    let huerfano = 0;
    for (const v of filtradas) {
      const estadoVenta = String(v.estado || '').toUpperCase();
      if (estadoVenta === 'ANULADA' || estadoVenta === 'ESPERA_PAGO') continue;
      if (String(v.canal || '').toUpperCase() !== 'TARJETA') continue;
      const monto = money(Number(v.montoTotal || 0));
      tarjetaBruto = money(tarjetaBruto + monto);
      if (!v.id || !cubiertos.has(v.id)) huerfano = money(huerfano + monto);
    }
    return {
      enCaja: money(totales.entradas - tarjetaBruto + base.liquidadoNeto),
      porLiquidarNeto: money(base.porLiquidarNeto + huerfano),
      porLiquidarBruto: money(base.porLiquidarBruto + huerfano),
      comisiones: base.comisiones,
      nPendientes: base.nPendientes,
    };
  }, [filtradas, pagosFiltrados, totales.entradas]);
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
    pasarelas,
    pagos,
    pagosFiltrados,
    subtitulo: subtituloFlujo(loading, totales.movimientos, totales.cobradas, totales.fiadosN),
  };
}
