'use client';

import { useCallback, useEffect, useState } from 'react';
import { FinanzasPantalla } from '@/components/finanzas/finanzas-pantalla';
import { MetricaFinanza } from '@/components/finanzas/metrica-finanza';
import { ratiosDelMes, type Ratios } from '@/lib/finanzas/ratios';
import { onLive } from '@/lib/live';

function nombreMes(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return 'Este mes';
  return new Intl.DateTimeFormat('es-PE', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function pct(n: number | null | undefined) {
  return n == null ? '—' : `${n.toFixed(1)}%`;
}

function veces(n: number | null | undefined) {
  return n == null ? '—' : `${n.toFixed(2)} veces`;
}

function dias(n: number | null | undefined) {
  return n == null ? '—' : `${n.toFixed(1)} días`;
}

export default function RatiosFinanzasPage() {
  const [data, setData] = useState<Ratios | null>(null);

  const cargar = useCallback(async () => {
    try {
      setData(await ratiosDelMes());
    } catch {
      /* conserva lo último */
    }
  }, []);

  useEffect(() => {
    void cargar();
    return onLive(() => void cargar());
  }, [cargar]);

  return (
    <FinanzasPantalla titulo="Ratios">
      <p className="mb-4 text-[12px] text-[#616161]">
        {data ? `Este mes · ${nombreMes(data.hasta)}` : 'Este mes'}
      </p>
      <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        <MetricaFinanza
          label="Margen bruto"
          value={data ? pct(data.margenBruto) : '—'}
          nota="Ventas menos el costo de lo vendido."
          tono={data?.margenBruto != null && data.margenBruto > 0 ? 'ok' : undefined}
        />
        <MetricaFinanza
          label="Margen neto"
          value={data ? pct(data.margenNeto) : '—'}
          nota="Lo que queda después del costo y los gastos."
          tono={data?.margenNeto == null ? undefined : data.margenNeto >= 0 ? 'ok' : 'bad'}
        />
        <MetricaFinanza
          label="Margen de contribución"
          value={data ? pct(data.margenContribucion) : '—'}
          nota="Después del costo y la comisión de pasarela."
          tono={data?.margenContribucion != null && data.margenContribucion > 0 ? 'ok' : undefined}
        />
        {data?.rotacion != null ? (
          <MetricaFinanza
            label="Rotación de inventario"
            value={veces(data.rotacion)}
            nota="Costo de lo vendido sobre el inventario actual."
          />
        ) : null}
        {data?.diasCxc != null ? (
          <MetricaFinanza
            label="Días de CxC"
            value={dias(data.diasCxc)}
            nota="Tiempo medio para cobrar lo fiado."
          />
        ) : null}
        {data?.diasCxp != null ? (
          <MetricaFinanza
            label="Días de CxP"
            value={dias(data.diasCxp)}
            nota="Tiempo medio para pagar a proveedores."
          />
        ) : null}
      </div>
    </FinanzasPantalla>
  );
}
