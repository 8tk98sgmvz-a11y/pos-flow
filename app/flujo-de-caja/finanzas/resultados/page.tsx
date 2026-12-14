'use client';

import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Card, Text } from '@/components/ui';
import { useFinanzas } from '@/hooks/useFinanzas';

const filas = [
  { clave: 'ventas' as const, label: 'Ventas cobradas' },
  { clave: 'costo' as const, label: 'Costo de lo vendido' },
  { clave: 'utilidadBruta' as const, label: 'Utilidad bruta' },
  { clave: 'gastos' as const, label: 'Gastos' },
  { clave: 'utilidadNeta' as const, label: 'Utilidad neta' },
];

export default function ResultadosFinanzasPage() {
  const pnl = useFinanzas();

  return (
    <FlujoShell>
      <FastBackLink href="/flujo-de-caja/finanzas" className="text-caption text-primary">
        ← Finanzas
      </FastBackLink>
      <Text variant="caption" className="mt-ds-2 mb-ds-4">
        Lo cobrado, menos el costo y los gastos. El fiado no entra como venta cobrada.
      </Text>
      <Card className="max-w-lg p-ds-5">
        {filas.map((fila) => (
          <div
            key={fila.clave}
            className="flex items-center justify-between py-ds-3 border-b border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] last:border-0"
          >
            <Text variant="body">{fila.label}</Text>
            <Text
              variant="body"
              className={`tabular-nums ${fila.clave === 'utilidadNeta' ? 'text-success font-semibold' : ''}`}
            >
              {pnl.soles(pnl[fila.clave])}
            </Text>
          </div>
        ))}
        <div className="flex items-center justify-between pt-ds-3">
          <Text variant="caption">Margen sobre ventas</Text>
          <Text variant="headline" className="tabular-nums">
            {pnl.margen.toFixed(1)}%
          </Text>
        </div>
      </Card>
    </FlujoShell>
  );
}
