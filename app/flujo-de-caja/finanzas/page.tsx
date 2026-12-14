'use client';

import Link from 'next/link';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Text } from '@/components/ui';
import { FlujoTotales } from '@/components/dashboard/flujo-totales';
import { seccionesFinanzas } from '@/lib/finanzas/enlaces';
import { useFlujo } from '@/lib/flujo/use-flujo';

export default function FinanzasFlujoPage() {
  const { totales, pasarelas } = useFlujo();
  return (
    <FlujoShell>
      <FastBackLink href="/flujo-de-caja" className="text-caption text-primary">
        ← Flujo
      </FastBackLink>
      <Text as="h2" variant="headline" className="mt-ds-1 mb-ds-4">
        Finanzas
      </Text>
      <FlujoTotales
        enCaja={pasarelas.enCaja}
        cobradas={totales.cobradas}
        porLiquidarNeto={pasarelas.porLiquidarNeto}
        porLiquidarBruto={pasarelas.porLiquidarBruto}
        comisiones={pasarelas.comisiones}
        fiadosMonto={totales.fiadosMonto}
        fiadosN={totales.fiadosN}
      />
      <div className="grid max-w-3xl gap-2">
        {seccionesFinanzas.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#D0D5DD] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:border-[#1A1A1A]"
          >
            <span>
              <Text as="span" variant="body" className="block">
                {seccion.titulo}
              </Text>
              <Text as="span" variant="caption" className="block mt-ds-1">
                {seccion.texto}
              </Text>
            </span>
            <span className="text-subtle text-body" aria-hidden>
              ›
            </span>
          </Link>
        ))}
      </div>
    </FlujoShell>
  );
}
