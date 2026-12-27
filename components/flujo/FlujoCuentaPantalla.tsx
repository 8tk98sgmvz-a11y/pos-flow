'use client';

import { useMemo, useState } from 'react';
import { MovimientoModal } from '@/components/caja/MovimientoModal';
import { FlujoDateRange } from '@/components/dashboard/flujo-date-range';
import { MovimientosLista } from '@/components/dashboard/flujo-movimientos';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { GlassPillGroup } from '@/components/ui';
import { useFlujo } from '@/lib/flujo/use-flujo';
import { cajaDeCuenta, ventaDeCuenta } from '@/lib/flujo/pertenece';
import { FLUJO_RUTAS, fichaCuenta } from '@/lib/flujo/rutas';
import type { FiltroFlujo } from '@/lib/flujo/tipos';
import { pingLive } from '@/lib/live';
import { initialValuesVacios, type InitialValuesMovimiento } from '@/lib/voz/schema';
import type { CuentaBanco } from '@/lib/cuentas-banco';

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

export function FlujoCuentaPantalla({ cuenta }: { cuenta: CuentaBanco }) {
  const ficha = fichaCuenta(cuenta);
  const { loading, filtro, setFiltro, desde, setDesde, hasta, setHasta, filtradas, cajaFiltrada, cuentas, cuadreCuentas, pagosFiltrados } =
    useFlujo();
  const [mov, setMov] = useState(false);
  const ventas = useMemo(() => filtradas.filter((v) => ventaDeCuenta(v, cuenta)), [filtradas, cuenta]);
  const caja = useMemo(() => cajaFiltrada.filter((m) => cajaDeCuenta(m, cuenta)), [cajaFiltrada, cuenta]);
  const saldo = Number(cuentas[cuenta] || 0);
  const cuadre = cuadreCuentas?.[cuenta];
  const inicial: InitialValuesMovimiento = { ...initialValuesVacios(), cuenta, canal: cuenta };

  return (
    <FlujoShell title={ficha.label}>
      <div className="mx-auto w-full max-w-3xl">
        <FastBackLink href={FLUJO_RUTAS.hub}>← Flujo de Caja</FastBackLink>
        <div className="mt-4 rounded-2xl border border-[#E3E3E3] bg-white p-4">
          <p className="text-[12px] text-[#616161]">{ficha.label}</p>
          <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em]" style={{ color: saldo < 0 ? '#d92d20' : ficha.color }}>
            {soles(saldo)}
          </p>
          <p className="mt-2 text-[12px] text-[#616161]">
            Ledger {soles(cuadre?.ledger ?? saldo)}
            {cuadre ? ` · ${cuadre.cuadre} · ${cuadre.conciliacion}` : ''}
          </p>
          {cuenta === 'BCP' ? <p className="mt-2 text-[12px] text-[#616161]">Los cobros Yape entran a esta cuenta.</p> : null}
          {cuenta === 'BBVA' ? <p className="mt-2 text-[12px] text-[#616161]">Los cobros Plin entran a esta cuenta.</p> : null}
          <button
            type="button"
            onClick={() => setMov(true)}
            className="mt-4 h-11 w-full rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white"
          >
            Nuevo movimiento en {ficha.label}
          </button>
        </div>

        <div className="mt-4">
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
        </div>

        <MovimientosLista
          ventas={ventas}
          caja={caja}
          pagos={pagosFiltrados}
          loading={loading}
          titulo={`Movimientos de ${ficha.label}`}
          vacio={`No hay movimientos de ${ficha.label} en este período.`}
        />
      </div>
      {mov ? (
        <MovimientoModal
          initialValues={inicial}
          onCerrar={() => setMov(false)}
          onListo={() => pingLive()}
        />
      ) : null}
    </FlujoShell>
  );
}
