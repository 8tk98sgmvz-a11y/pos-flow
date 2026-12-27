'use client';

import { useEffect, useState } from 'react';
import { FlujoTotales } from '@/components/dashboard/flujo-totales';
import { EstadosFinancieros, type LibroFinanzas } from '@/components/dashboard/estados-financieros';
import { FinanzasPantalla } from '@/components/finanzas/finanzas-pantalla';
import type { SaldosCuentas } from '@/lib/cuentas-banco';
import type { CuadreCuentas } from '@/lib/flujo/cuadre';
import { onLive } from '@/lib/live';

type LibroVista = LibroFinanzas & {
  tarjetas: {
    efectivo: number;
    billeteras: number;
    porLiquidar: number;
    comisiones: number;
    fiados: number;
    fiadosN: number;
    cobradas: number;
  };
  saldos?: { cuentas?: Partial<SaldosCuentas> };
  cuadreCuentas?: CuadreCuentas;
};

const VACIO: LibroVista = {
  cuadre: { activo: 0, pasivo: 0, patrimonio: 0, diferencia: 0 },
  resultados: { ventas: 0, costo: 0, utilidadBruta: 0, gastos: 0, utilidadNeta: 0, otros: 0 },
  personal: { aportes: 0, retiros: 0 },
  flujo: { efectivo: 0, billeteras: 0, banco: 0, porLiquidar: 0, neto: 0 },
  tarjetas: {
    efectivo: 0,
    billeteras: 0,
    porLiquidar: 0,
    comisiones: 0,
    fiados: 0,
    fiadosN: 0,
    cobradas: 0,
  },
};

export default function ResultadosFinanzasPage() {
  const [libro, setLibro] = useState<LibroVista>(VACIO);
  const [tab, setTab] = useState<'resultados' | 'flujo'>('resultados');

  useEffect(() => {
    let seq = 0;
    let inflight = false;
    const cargar = async () => {
      if (inflight) return;
      inflight = true;
      const id = ++seq;
      try {
        const res = await fetch('/api/ledger', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as LibroVista;
        if (id !== seq || !data?.cuadre || !data?.resultados) return;
        setLibro({
          ...VACIO,
          ...data,
          tarjetas: { ...VACIO.tarjetas, ...(data.tarjetas || {}) },
        });
      } catch {
        /* ignore */
      } finally {
        inflight = false;
      }
    };
    void cargar();
    const stop = onLive(() => void cargar());
    const poll = window.setInterval(() => void cargar(), 1500);
    return () => {
      stop();
      window.clearInterval(poll);
    };
  }, []);

  return (
    <FinanzasPantalla titulo="Resultados">
      <FlujoTotales
        enCaja={libro.tarjetas.efectivo}
        billeteras={libro.tarjetas.billeteras}
        cuentas={
          libro.saldos?.cuentas
            ? {
                EFECTIVO: Number(libro.saldos.cuentas.EFECTIVO || 0),
                BCP: Number(libro.saldos.cuentas.BCP || 0),
                BBVA: Number(libro.saldos.cuentas.BBVA || 0),
                INTERBANK: Number(libro.saldos.cuentas.INTERBANK || 0),
              }
            : undefined
        }
        cobradas={libro.tarjetas.cobradas}
        porLiquidarNeto={libro.tarjetas.porLiquidar}
        porLiquidarBruto={libro.tarjetas.porLiquidar}
        comisiones={libro.tarjetas.comisiones}
        fiadosMonto={libro.tarjetas.fiados}
        fiadosN={libro.tarjetas.fiadosN}
        cuadreCuentas={libro.cuadreCuentas}
      />
      <EstadosFinancieros libro={libro} tab={tab} onTab={setTab} />
    </FinanzasPantalla>
  );
}
