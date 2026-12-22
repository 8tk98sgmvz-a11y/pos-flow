'use client';

import { useEffect, useMemo, useState } from 'react';
import { listarCaja, type MovimientoCaja } from '@/lib/caja';
import { onLive } from '@/lib/live';
import { diaNegocio, money, brutoTarjetaDe, cuadrarVentas, leerPartes } from '@/lib/money';
import { listarPagos, resumenPasarelas, type PagoVista } from '@/lib/services/pagos';
import { leerPendientes } from '@/lib/optimistic';
import { listarVentas } from '@/lib/ledger';
import { saldosCuentasVacios, saldosDesdeMovimientos, type SaldosCuentas } from '@/lib/cuentas-banco';
import type { CuadreCuentas } from '@/lib/flujo/cuadre';
import { leerCajaPendiente, mezclarCajaPendiente, olvidarCajaConfirmada } from '@/lib/flujo/caja-pendiente';
import { diaAtras, filtrarPorFecha, filtrarVentas } from './filtrar';
import { mezclarPendientes } from './mezclar';
import { subtituloFlujo } from './subtitulo';
import type { FiltroFlujo, VentaFlujo } from './tipos';

type PeriodoLibro = {
  efectivo: number;
  billeteras: number;
  porLiquidar: number;
  banco: number;
  fiados: number;
  fiadosN: number;
  ventasCobradas: number;
  cobradasN: number;
  comisiones: number;
};

function rangoLibro(filtro: FiltroFlujo, desde: string, hasta: string) {
  const hoy = diaNegocio();
  if (filtro === 'todo') return '';
  if (filtro === 'hoy') return `?desde=${hoy}&hasta=${hoy}`;
  if (filtro === 'ayer') {
    const ayer = diaAtras(1);
    return `?desde=${ayer}&hasta=${ayer}`;
  }
  if (filtro === 'mes') return `?desde=${hoy.slice(0, 7)}-01&hasta=${hoy}`;
  const a = desde || hoy;
  const b = hasta || a;
  const inicio = a <= b ? a : b;
  const fin = a <= b ? b : a;
  return `?desde=${inicio}&hasta=${fin}`;
}

export function useFlujo() {
  const [ventas, setVentas] = useState<VentaFlujo[]>([]);
  const [caja, setCaja] = useState<MovimientoCaja[]>([]);
  const [pagos, setPagos] = useState<PagoVista[]>([]);
  const [libro, setLibro] = useState<PeriodoLibro | null>(null);
  const [cuentasLibro, setCuentasLibro] = useState<SaldosCuentas | null>(null);
  const [cuadreCuentas, setCuadreCuentas] = useState<CuadreCuentas | null>(null);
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
      olvidarCajaConfirmada(new Set(movimientos.map((row) => row.id)));
      setPagos(cobros);
      setLoading(false);
    };
    const schedule = () => {
      if (leerPendientes().length || leerCajaPendiente().length) setTick((n) => n + 1);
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
  const cajaConPendientes = useMemo(
    () => mezclarCajaPendiente(caja, leerCajaPendiente()),
    [caja, tick]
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
      const monto = brutoTarjetaDe(v);
      if (!monto) continue;
      tarjetaBruto = money(tarjetaBruto + monto);
      if (monto > 0 && v.id && cubiertos.has(v.id)) continue;
      huerfano = money(huerfano + monto);
    }
    let billeteras = 0;
    for (const v of filtradas) {
      const estadoVenta = String(v.estado || '').toUpperCase();
      if (estadoVenta === 'ANULADA' || estadoVenta === 'ESPERA_PAGO' || estadoVenta === 'CAMBIO') continue;
      if (String(v.canal || '').toUpperCase() === 'FIADO') continue;
      for (const parte of leerPartes(v.partes, v.canal, Number(v.montoTotal || 0))) {
        if (
          parte.canal === 'YAPE' ||
          parte.canal === 'PLIN' ||
          parte.canal === 'BANCO' ||
          parte.canal === 'TRANSFERENCIA' ||
          parte.canal === 'CCI' ||
          parte.canal === 'BCP' ||
          parte.canal === 'BBVA' ||
          parte.canal === 'INTERBANK'
        ) {
          billeteras = money(billeteras + parte.monto);
        }
      }
    }
    return {
      enCaja: money(totales.efectivo),
      efectivoEnCaja: money(totales.efectivo),
      billeterasLiquidadas: billeteras,
      liquidadoPasarela: money(base.liquidadoNeto),
      porLiquidarNeto: money(base.porLiquidarNeto + huerfano),
      porLiquidarBruto: money(base.porLiquidarBruto + huerfano),
      comisiones: base.comisiones,
      nPendientes: base.nPendientes,
    };
  }, [filtradas, pagosFiltrados, totales.entradas]);
  const cajaFiltrada = useMemo(
    () => filtrarPorFecha(cajaConPendientes, filtro, desde, hasta),
    [cajaConPendientes, filtro, desde, hasta]
  );

  useEffect(() => {
    let seq = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cargar = async () => {
      const id = ++seq;
      try {
        const res = await fetch(`/api/ledger${rangoLibro(filtro, desde, hasta)}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          periodo?: PeriodoLibro;
          saldos?: { cuentas?: Partial<SaldosCuentas> & { POR_LIQUIDAR?: number } };
          cuadreCuentas?: CuadreCuentas;
        };
        if (id !== seq) return;
        if (data.periodo) setLibro(data.periodo);
        if (data.cuadreCuentas) setCuadreCuentas(data.cuadreCuentas);
        if (data.saldos?.cuentas) {
          setCuentasLibro({
            ...saldosCuentasVacios(),
            EFECTIVO: money(Number(data.saldos.cuentas.EFECTIVO || 0)),
            BCP: money(Number(data.saldos.cuentas.BCP || 0)),
            BBVA: money(Number(data.saldos.cuentas.BBVA || 0)),
            INTERBANK: money(Number(data.saldos.cuentas.INTERBANK || 0)),
          });
        }
      } catch {
        /* ignore */
      }
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void cargar(), 80);
    };
    void cargar();
    const stop = onLive(schedule);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [filtro, desde, hasta]);

  const totalesLibro = libro
    ? {
        ...totales,
        cobradas: libro.cobradasN,
        fiadosN: libro.fiadosN,
        fiadosMonto: libro.fiados,
        efectivo: libro.efectivo,
        entradas: libro.ventasCobradas,
      }
    : totales;
  const pasarelasLibro = libro
    ? {
        ...pasarelas,
        enCaja: libro.efectivo,
        efectivoEnCaja: libro.efectivo,
        billeterasLiquidadas: libro.billeteras,
        liquidadoPasarela: libro.banco,
        porLiquidarNeto: libro.porLiquidar,
        porLiquidarBruto: libro.porLiquidar,
        comisiones: libro.comisiones,
      }
    : pasarelas;
  const cuentas = cuentasLibro || saldosDesdeMovimientos(conPendientes, cajaConPendientes);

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
    cajaTodas: cajaConPendientes,
    totales: totalesLibro,
    pasarelas: pasarelasLibro,
    cuentas,
    cuadreCuentas,
    pagos,
    pagosFiltrados,
    subtitulo: subtituloFlujo(loading, totales.movimientos, totales.cobradas, totales.fiadosN),
  };
}
