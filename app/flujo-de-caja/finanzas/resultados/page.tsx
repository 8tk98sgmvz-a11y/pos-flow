'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { Card, Text } from '@/components/ui';
import { resumenPnl, soles, type ResumenPnl } from '@/lib/pnl';

const vacio: ResumenPnl = {
  ventas: 0,
  costo: 0,
  utilidadBruta: 0,
  gastos: 0,
  utilidadNeta: 0,
  margen: 0,
};

const filas = [
  { clave: 'ventas', label: 'Ventas cobradas' },
  { clave: 'costo', label: 'Costo de lo vendido' },
  { clave: 'utilidadBruta', label: 'Utilidad bruta' },
  { clave: 'gastos', label: 'Gastos' },
  { clave: 'utilidadNeta', label: 'Utilidad neta' },
] as const;

export default function ResultadosFinanzasPage() {
  const [pnl, setPnl] = useState<ResumenPnl>(vacio);

  useEffect(() => {
    void resumenPnl().then(setPnl).catch(() => setPnl(vacio));
  }, []);

  return (
    <FlujoShell>
      <Link href="/flujo-de-caja/finanzas" className="text-caption text-primary">
        Finanzas
      </Link>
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
            <Text variant="body" className={fila.clave === 'utilidadNeta' ? 'text-success' : ''}>
              {soles(pnl[fila.clave])}
            </Text>
          </div>
        ))}
        <div className="flex items-center justify-between pt-ds-3">
          <Text variant="caption">Margen sobre ventas</Text>
          <Text variant="headline">{pnl.margen.toFixed(1)}%</Text>
        </div>
      </Card>
    </FlujoShell>
  );
}
