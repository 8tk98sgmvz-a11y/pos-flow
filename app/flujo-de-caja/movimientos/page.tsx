'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { MovimientosLista } from '@/components/dashboard/flujo-movimientos';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Text } from '@/components/ui';
import { filtrarPorFecha, rangoConsulta } from '@/lib/flujo/filtrar';
import { FLUJO_RUTAS } from '@/lib/flujo/rutas';
import { useFlujo } from '@/lib/flujo/use-flujo';

function Puntos() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <circle cx="3.5" cy="9" r="1.35" fill="currentColor" />
      <circle cx="9" cy="9" r="1.35" fill="currentColor" />
      <circle cx="14.5" cy="9" r="1.35" fill="currentColor" />
    </svg>
  );
}

function MovimientosFlujo() {
  const params = useSearchParams();
  const desde = params.get('desde') || '';
  const hasta = params.get('hasta') || '';
  const consulta = rangoConsulta(desde, hasta);
  const { loading, todas, cajaTodas, pagos } = useFlujo();
  const ventas = useMemo(
    () => (consulta ? filtrarPorFecha(todas, 'rango', consulta.desde, consulta.hasta) : todas),
    [todas, consulta]
  );
  const caja = useMemo(
    () => (consulta ? filtrarPorFecha(cajaTodas, 'rango', consulta.desde, consulta.hasta) : cajaTodas),
    [cajaTodas, consulta]
  );
  const cobros = useMemo(
    () => (consulta ? filtrarPorFecha(pagos, 'rango', consulta.desde, consulta.hasta) : pagos),
    [pagos, consulta]
  );
  const filtro = consulta ? `?desde=${consulta.desde}&hasta=${consulta.hasta}` : '';

  return (
    <FlujoShell title="Movimientos">
      <FastBackLink href={FLUJO_RUTAS.hub}>← Flujo de Caja</FastBackLink>
      <div className="mb-ds-4 mt-4 flex items-center justify-between gap-ds-3">
        <Text as="h2" variant="headline">
          Movimientos
        </Text>
        <Link
          href={`/flujo-de-caja/movimientos/filtrar${filtro}`}
          aria-label="Filtrar movimientos"
          className="flex h-8 w-8 items-center justify-center text-foreground"
        >
          <Puntos />
        </Link>
      </div>
      <MovimientosLista
        ventas={ventas}
        caja={caja}
        pagos={cobros}
        loading={loading}
        vacio={consulta ? 'No hay entradas ni salidas en estas fechas.' : 'No hay entradas ni salidas.'}
      />
    </FlujoShell>
  );
}

export default function MovimientosFlujoPage() {
  return (
    <Suspense fallback={null}>
      <MovimientosFlujo />
    </Suspense>
  );
}
