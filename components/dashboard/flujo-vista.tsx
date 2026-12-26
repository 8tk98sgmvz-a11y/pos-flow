'use client';

import { useState } from 'react';
import { FlujoDateRange } from '@/components/dashboard/flujo-date-range';
import { FlujoPageHeader } from '@/components/dashboard/flujo-page-header';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { MovimientoModal } from '@/components/caja/MovimientoModal';
import { SiriVoiceOrb } from '@/components/flujo/SiriVoiceOrb';
import { initialValuesVacios, type InitialValuesMovimiento } from '@/lib/voz/schema';
import { ButtonLink, GlassPillGroup } from '@/components/ui';
import { useFlujo } from '@/lib/flujo/use-flujo';
import type { FiltroFlujo } from '@/lib/flujo/tipos';
import { pingLive } from '@/lib/live';
import { FlujoMovimientos } from './flujo-movimientos';
import { FlujoTotales } from './flujo-totales';

const FILTROS: [FiltroFlujo, string][] = [
  ['hoy', 'Hoy'],
  ['ayer', 'Ayer'],
  ['mes', 'Este mes'],
  ['todo', 'Todo'],
  ['rango', 'Rango'],
];

export function FlujoVista() {
  const {
    loading,
    filtro,
    setFiltro,
    desde,
    setDesde,
    hasta,
    setHasta,
    filtradas,
    cajaFiltrada,
    totales,
    pasarelas,
    cuentas,
    cuadreCuentas,
    pagosFiltrados,
    subtitulo,
  } = useFlujo();
  const [mov, setMov] = useState(false);
  const [inicial, setInicial] = useState<InitialValuesMovimiento>(initialValuesVacios());

  return (
    <FlujoShell
      action={
        <div className="flex items-center gap-2">
          <ButtonLink href="/flujo-de-caja/finanzas" variant="ghost" className="h-8 px-ds-3 text-caption">
            Finanzas
          </ButtonLink>
          <button
            type="button"
            aria-label="Nuevo movimiento"
            onClick={() => {
              setInicial(initialValuesVacios());
              setMov(true);
            }}
            className="glass-button flex h-10 w-10 items-center justify-center p-0 text-[22px] leading-none text-[#008060]"
          >
            +
          </button>
        </div>
      }
    >
      <FlujoPageHeader subtitle={subtitulo} />

      <GlassPillGroup
        label="Período"
        className="mb-ds-4"
        options={FILTROS.map(([id, label]) => ({ id, label }))}
        value={filtro}
        onChange={setFiltro}
      />

      {filtro === 'rango' && (
        <FlujoDateRange desde={desde} hasta={hasta} onDesde={setDesde} onHasta={setHasta} />
      )}

      <FlujoTotales
        enCaja={pasarelas.efectivoEnCaja}
        billeteras={pasarelas.billeterasLiquidadas}
        cuentas={cuentas}
        cobradas={totales.cobradas}
        porLiquidarNeto={pasarelas.porLiquidarNeto}
        porLiquidarBruto={pasarelas.porLiquidarBruto}
        comisiones={pasarelas.comisiones}
        fiadosMonto={totales.fiadosMonto}
        fiadosN={totales.fiadosN}
        cuadreCuentas={cuadreCuentas}
      />
      <FlujoMovimientos filas={filtradas} caja={cajaFiltrada} pagos={pagosFiltrados} loading={loading} />
      {mov ? (
        <MovimientoModal
          initialValues={inicial}
          onCerrar={() => {
            setMov(false);
            setInicial(initialValuesVacios());
          }}
          onListo={() => pingLive()}
        />
      ) : null}
      <SiriVoiceOrb
        onHandoff={(valores) => {
          setInicial(valores);
          setMov(true);
        }}
      />
    </FlujoShell>
  );
}
