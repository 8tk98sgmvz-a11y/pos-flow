'use client';

import { Card, GlassPillGroup, Text } from '@/components/ui';

export type LibroFinanzas = {
  cuadre: { activo: number; pasivo: number; patrimonio: number; diferencia: number };
  resultados: {
    ventas: number;
    costo: number;
    utilidadBruta: number;
    gastos: number;
    utilidadNeta: number;
    otros: number;
  };
  personal: { aportes: number; retiros: number };
  flujo: { efectivo: number; billeteras: number; banco: number; porLiquidar: number; neto: number };
};

function soles(n: number) {
  return `S/ ${Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function Fila({ label, value, fuerte }: { label: string; value: number; fuerte?: boolean }) {
  return (
    <div className="flex items-center justify-between py-ds-3 border-b border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] last:border-0">
      <Text variant="body">{label}</Text>
      <Text variant="body" className={`tabular-nums ${fuerte ? 'font-semibold text-success' : ''}`}>
        {soles(value)}
      </Text>
    </div>
  );
}

export function EstadosFinancieros({
  libro,
  tab,
  onTab,
}: {
  libro: LibroFinanzas;
  tab: 'resultados' | 'flujo';
  onTab: (tab: 'resultados' | 'flujo') => void;
}) {
  const cuadra = Math.abs(libro.cuadre.diferencia) < 0.001;

  return (
    <section className="mb-ds-5 max-w-3xl">
      <Text as="h3" variant="headline" className="mb-ds-3">
        Estados Financieros
      </Text>
      <div className="mb-ds-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <Text variant="caption">Activo = Pasivo + Patrimonio</Text>
          <Text as="p" variant="title" className="mt-1 text-[22px] font-semibold tabular-nums tracking-[-0.03em]">
            {soles(libro.cuadre.activo)}
          </Text>
          <Text variant="caption" className="mt-2">
            Pasivo {soles(libro.cuadre.pasivo)} · Patrimonio {soles(libro.cuadre.patrimonio)}
          </Text>
        </Card>
        <Card className={`p-4 ${cuadra ? 'border-l-4 border-l-[#008060]' : 'border-l-4 border-l-[#d92d20]'}`}>
          <Text variant="caption">Diferencia</Text>
          <Text
            as="p"
            variant="title"
            className={`mt-1 text-[22px] font-semibold tabular-nums tracking-[-0.03em] ${cuadra ? 'text-[#008060]' : 'text-[#d92d20]'}`}
          >
            {soles(libro.cuadre.diferencia)}
          </Text>
          <Text variant="caption" className="mt-2">
            {cuadra ? 'Los libros cuadran' : 'Hay un asiento por revisar'}
          </Text>
        </Card>
      </div>

      <GlassPillGroup
        label="Estado"
        className="mb-ds-3"
        options={[
          { id: 'resultados', label: 'Estado de Resultados' },
          { id: 'flujo', label: 'Flujo de Efectivo' },
        ]}
        value={tab}
        onChange={onTab}
      />

      {tab === 'resultados' ? (
        <Card className="p-ds-5">
          <Text variant="caption" className="mb-ds-2">
            Negocio
          </Text>
          <Fila label="Ventas" value={libro.resultados.ventas} />
          <Fila label="Costo de lo vendido" value={libro.resultados.costo} />
          <Fila label="Utilidad bruta" value={libro.resultados.utilidadBruta} />
          <Fila label="Gastos operativos" value={libro.resultados.gastos} />
          <Fila label="Utilidad neta" value={libro.resultados.utilidadNeta} fuerte />
          <Text variant="caption" className="mt-ds-4 mb-ds-2">
            Personal
          </Text>
          <Fila label="Aportes" value={libro.personal.aportes} />
          <Fila label="Retiros" value={libro.personal.retiros} />
        </Card>
      ) : (
        <Card className="p-ds-5">
          <Fila label="Efectivo en caja" value={libro.flujo.efectivo} />
          <Fila label="Billeteras" value={libro.flujo.billeteras} />
          <Fila label="Banco liquidado" value={libro.flujo.banco} />
          <Fila label="Pasarela por liquidar" value={libro.flujo.porLiquidar} />
          <Fila label="Efectivo disponible" value={libro.flujo.neto} fuerte />
        </Card>
      )}
    </section>
  );
}
