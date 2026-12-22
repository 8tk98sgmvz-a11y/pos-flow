'use client';

import { useCallback, useEffect, useState } from 'react';
import { FinanzasPantalla } from '@/components/finanzas/finanzas-pantalla';
import { MetricaFinanza } from '@/components/finanzas/metrica-finanza';
import { Card, Text } from '@/components/ui';
import { equilibrioDelMes, type Equilibrio } from '@/lib/finanzas/equilibrio';
import { onLive } from '@/lib/live';
import { soles } from '@/lib/pnl';

function nombreMes(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return 'Este mes';
  return new Intl.DateTimeFormat('es-PE', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export default function EquilibrioFinanzasPage() {
  const [data, setData] = useState<Equilibrio | null>(null);

  const cargar = useCallback(async () => {
    try {
      setData(await equilibrioDelMes());
    } catch {
      /* conserva lo último */
    }
  }, []);

  useEffect(() => {
    void cargar();
    return onLive(() => void cargar());
  }, [cargar]);

  const punto = data?.punto;
  const seguridad = data?.seguridadSoles;
  const cubre = punto != null && seguridad != null && seguridad >= 0;

  return (
    <FinanzasPantalla titulo="Punto de Equilibrio">
      <p className="mb-4 text-[12px] text-[#616161]">
        {data ? `Este mes · ${nombreMes(data.hasta)}` : 'Este mes'}
      </p>
      <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="border-l-4 border-l-[#1A1A1A] p-5 sm:col-span-2">
          <Text variant="caption">Punto de equilibrio</Text>
          <Text as="p" variant="large" className="mt-2 tabular-nums">
            {punto == null ? '—' : soles(punto)}
          </Text>
          <Text variant="caption" className="mt-2">
            {punto == null
              ? 'Hace falta un margen de contribución para calcularlo.'
              : 'Ventas del mes necesarias para cubrir los gastos fijos.'}
          </Text>
        </Card>
        <MetricaFinanza
          label="Gastos fijos del mes"
          value={data ? soles(data.gastos) : '—'}
          nota="Gastos operativos del negocio. Los retiros no entran."
        />
        <MetricaFinanza
          label="Margen de contribución"
          value={data ? `${data.margen.toFixed(1)}%` : '—'}
          nota="Lo que queda de cada sol vendido, después del costo."
          tono={data && data.margen > 0 ? 'ok' : undefined}
        />
        <div className="sm:col-span-2">
        <MetricaFinanza
          label="Margen de seguridad"
          value={data?.seguridadPct == null ? '—' : `${data.seguridadPct.toFixed(1)}%`}
          nota={
            seguridad == null
              ? 'Cuánto pueden bajar las ventas sin perder.'
              : cubre
                ? `${soles(seguridad)} por encima del equilibrio.`
                : `${soles(Math.abs(seguridad))} por debajo del equilibrio.`
          }
          tono={seguridad == null ? undefined : cubre ? 'ok' : 'bad'}
        />
        </div>
      </div>
    </FinanzasPantalla>
  );
}
