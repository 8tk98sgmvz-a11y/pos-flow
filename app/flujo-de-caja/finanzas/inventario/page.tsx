'use client';

import { useCallback, useEffect, useState } from 'react';
import { FinanzasPantalla } from '@/components/finanzas/finanzas-pantalla';
import { MetricaFinanza } from '@/components/finanzas/metrica-finanza';
import { Card, Text } from '@/components/ui';
import { inventarioFinanzas, type InventarioFinanzas } from '@/lib/finanzas/inventario';
import { onLive } from '@/lib/live';
import { soles } from '@/lib/pnl';

function unidades(n: number) {
  return Number(n || 0).toLocaleString('es-PE', { maximumFractionDigits: 2 });
}

export default function InventarioFinanzasPage() {
  const [data, setData] = useState<InventarioFinanzas | null>(null);
  const [listo, setListo] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setData(await inventarioFinanzas());
    } catch {
      /* conserva lo último */
    } finally {
      setListo(true);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return onLive(() => void cargar());
  }, [cargar]);

  const filas = data?.filas || [];

  return (
    <FinanzasPantalla titulo="Inventario">
      <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="border-l-4 border-l-[#1A1A1A] p-5 sm:col-span-2">
          <Text variant="caption">Valor total del inventario</Text>
          <Text as="p" variant="large" className="mt-2 tabular-nums">
            {data ? soles(data.valor) : '—'}
          </Text>
          <Text variant="caption" className="mt-2">
            Costo por unidades en Tienda y Almacén.
          </Text>
        </Card>
        {data?.rotacion != null ? (
          <div className="sm:col-span-2">
            <MetricaFinanza
              label="Rotación de inventario"
              value={`${data.rotacion.toFixed(2)} veces`}
              nota="Costo de lo vendido este mes sobre el valor actual."
            />
          </div>
        ) : null}
      </div>

      <div className="mt-4 max-w-3xl overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
        {!listo ? (
          <p className="px-4 py-8 text-center text-[13px] text-[#616161]">Cargando…</p>
        ) : null}
        {listo && filas.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-[#616161]">
            Todavía no hay productos en inventario.
          </p>
        ) : null}
        {filas.length > 0 ? (
          <div className="flex items-center justify-between gap-3 border-b border-[#E3E3E3] px-4 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#616161]">Producto</p>
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#616161]">Valor</p>
          </div>
        ) : null}
        {filas.map((fila, i) => (
          <div
            key={fila.id}
            className={`flex items-start justify-between gap-3 px-4 py-3.5 ${
              i === 0 ? '' : 'border-t border-[#E3E3E3]'
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium text-[#1A1A1A]">{fila.nombre}</p>
              <p className="mt-1 text-[12px] text-[#616161]">
                {unidades(fila.unidades)} en stock · Costo {soles(fila.costo)}
              </p>
            </div>
            <p className="shrink-0 text-[14px] font-semibold tabular-nums text-[#1A1A1A]">{soles(fila.valor)}</p>
          </div>
        ))}
      </div>
    </FinanzasPantalla>
  );
}
