'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Money } from './money';

function Kpi({
  label,
  children,
  tone,
}: {
  label: string;
  children: ReactNode;
  tone?: 'ok' | 'bad';
}) {
  return (
    <div className="rounded-2xl border border-[#E3E3E3] bg-white p-4">
      <p className="text-[12px] font-medium tracking-[-0.01em] text-[#616161]">{label}</p>
      <div
        className={`mt-2 tabular-nums ${
          tone === 'ok'
            ? 'text-[18px] font-semibold tracking-[-0.02em] text-[#008060]'
            : tone === 'bad'
              ? 'text-[18px] font-semibold tracking-[-0.02em] text-[#d92d20]'
              : ''
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function InicioDia({
  ventasMonto,
  entradas,
  salidas,
  saldo,
  billeteras = 0,
  porLiquidar = 0,
  cxcTotal = 0,
  cxcN = 0,
}: {
  ventasMonto: number;
  entradas: number;
  salidas: number;
  saldo: number;
  billeteras?: number;
  porLiquidar?: number;
  cxcTotal?: number;
  cxcN?: number;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-[#1A1A1A]">Hoy</p>
          <p className="text-[12px] text-[#616161]">Operación · caja · cobros</p>
        </div>
        <div className="flex gap-3">
          <Link href="/pos" className="text-[12px] font-semibold text-[#1A1A1A]">
            Abrir POS ›
          </Link>
          <Link href="/arqueo" className="text-[12px] font-medium text-[#616161] hover:text-[#1A1A1A]">
            Arqueo ›
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Kpi label="Ventas cobradas">
          <Money value={ventasMonto} size="md" />
        </Kpi>
        <Kpi label="Entradas" tone="ok">
          <span>
            <span className="mr-1 text-[0.72em] font-semibold opacity-80">S/</span>
            {entradas.toFixed(2)}
          </span>
        </Kpi>
        <Kpi label="Salidas" tone="bad">
          <span>
            <span className="mr-1 text-[0.72em] font-semibold opacity-80">S/</span>
            {salidas.toFixed(2)}
          </span>
        </Kpi>
        <Kpi label="Efectivo en caja">
          <Money value={saldo} size="md" />
        </Kpi>
        <Kpi label="Billeteras liquidadas">
          <Money value={billeteras} size="md" />
        </Kpi>
        <Kpi label="Por liquidar · pasarela">
          <Money value={porLiquidar} size="md" />
        </Kpi>
        <Kpi label="Fiados por cobrar">
          <Link href="/cuentas?tab=cobrar" className="block">
            <Money value={cxcTotal} size="md" />
            <span className="mt-1 block text-[11px] font-normal text-[#616161]">{cxcN} cuentas</span>
          </Link>
        </Kpi>
      </div>
    </section>
  );
}
