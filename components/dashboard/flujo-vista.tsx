'use client';

import { useState } from 'react';
import { FlujoDateRange } from '@/components/dashboard/flujo-date-range';
import { FlujoPageHeader } from '@/components/dashboard/flujo-page-header';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FlujoEnlace, FlujoGrupo } from '@/components/flujo/FlujoEnlace';
import { MovimientoModal } from '@/components/caja/MovimientoModal';
import { SiriVoiceOrb } from '@/components/flujo/SiriVoiceOrb';
import { initialValuesVacios, type InitialValuesMovimiento } from '@/lib/voz/schema';
import { GlassPillGroup } from '@/components/ui';
import { CUENTAS_BANCO } from '@/lib/cuentas-banco';
import { useFlujo } from '@/lib/flujo/use-flujo';
import { FLUJO_RUTAS, rutaCuentaFlujo } from '@/lib/flujo/rutas';
import type { FiltroFlujo } from '@/lib/flujo/tipos';
import { pingLive } from '@/lib/live';
import { FlujoMovimientos } from './flujo-movimientos';

const FILTROS: [FiltroFlujo, string][] = [
  ['hoy', 'Hoy'],
  ['ayer', 'Ayer'],
  ['mes', 'Este mes'],
  ['todo', 'Todo'],
  ['rango', 'Rango'],
];

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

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
    pasarelas,
    cuentas,
    cuadreCuentas,
    pagosFiltrados,
    subtitulo,
  } = useFlujo();
  const [mov, setMov] = useState(false);
  const [inicial, setInicial] = useState<InitialValuesMovimiento>(initialValuesVacios());
  const disponible = CUENTAS_BANCO.reduce((acc, cuenta) => acc + Number(cuentas[cuenta.id] || 0), 0);

  return (
    <FlujoShell
      action={
        <div className="flex items-center gap-2">
          <SiriVoiceOrb
            cabecera
            onHandoff={(valores) => {
              setInicial(valores);
              setMov(true);
            }}
          />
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
      <div className="mx-auto w-full max-w-3xl">
        <FlujoPageHeader subtitle={subtitulo} />
        <div className="mb-4 rounded-2xl border border-[#E3E3E3] bg-white px-4 py-3">
          <p className="text-[12px] text-[#616161]">Disponible en cuentas</p>
          <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#1A1A1A]">{soles(disponible)}</p>
        </div>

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

        <FlujoGrupo titulo="CUENTAS">
          {CUENTAS_BANCO.map((cuenta) => {
            const saldo = Number(cuentas[cuenta.id] || 0);
            const cuadre = cuadreCuentas?.[cuenta.id];
            return (
              <FlujoEnlace
                key={cuenta.id}
                href={rutaCuentaFlujo(cuenta.id)}
                titulo={cuenta.label}
                detalle={
                  cuenta.id === 'BCP'
                    ? 'Yape se asienta aquí'
                    : cuenta.id === 'BBVA'
                      ? 'Plin se asienta aquí'
                      : cuadre
                        ? `${cuadre.cuadre} · ${cuadre.conciliacion}`
                        : 'Saldo de la cuenta'
                }
                valor={soles(saldo)}
                tono={saldo < 0 ? '#d92d20' : cuenta.color}
                icono={
                  cuenta.id === 'EFECTIVO' ? (
                    <span
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: cuenta.color }}
                    >
                      {cuenta.iniciales}
                    </span>
                  ) : (
                    <span className="inline-flex h-8 items-center rounded-lg bg-white px-1.5 ring-1 ring-black/10">
                      <img src={cuenta.img} alt="" className="h-5 w-[72px] object-contain object-left" />
                    </span>
                  )
                }
              />
            );
          })}
        </FlujoGrupo>

        <FlujoGrupo titulo="PENDIENTE">
          <FlujoEnlace
            href={FLUJO_RUTAS.porLiquidar}
            titulo="Por liquidar"
            detalle="Pasarela pendiente de liquidar"
            valor={soles(cuadreCuentas?.POR_LIQUIDAR?.ledger ?? pasarelas.porLiquidarNeto)}
            tono="#1F4E9A"
          />
          <FlujoEnlace
            href={FLUJO_RUTAS.comisiones}
            titulo="Comisiones"
            detalle="Retenido por la pasarela"
            valor={soles(pasarelas.comisiones)}
            tono="#8A6A00"
          />
          <FlujoEnlace
            href={FLUJO_RUTAS.fiados}
            titulo="Fiados por cobrar"
            detalle="Abre las cuentas por cobrar · no entra a caja"
          />
        </FlujoGrupo>

        <FlujoGrupo titulo="OPERAR">
          <FlujoEnlace href={FLUJO_RUTAS.movimientos} titulo="Movimientos" detalle="Entradas, salidas y cobros" />
          <FlujoEnlace href={FLUJO_RUTAS.arqueo} titulo="Arqueo" detalle="Cerrar y cuadrar el cajón" />
          <FlujoEnlace href={FLUJO_RUTAS.finanzas} titulo="Finanzas" detalle="Resultados, margen y ratios" />
        </FlujoGrupo>

        <FlujoMovimientos filas={filtradas} caja={cajaFiltrada} pagos={pagosFiltrados} loading={loading} />
      </div>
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
    </FlujoShell>
  );
}
