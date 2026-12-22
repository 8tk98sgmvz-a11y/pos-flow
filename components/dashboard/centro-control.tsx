'use client';

import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { InicioArranque } from '@/components/dashboard/inicio-arranque';
import { InicioDia } from '@/components/dashboard/inicio-dia';
import { ButtonLink } from '@/components/ui';
import { useCentro } from '@/lib/centro/use-centro';

export function CentroControl() {
  const data = useCentro();

  return (
    <DashboardShell
      action={
        <ButtonLink href="/pos" variant="primary" className="h-9 rounded-xl px-4 text-[13px] font-semibold tracking-[-0.01em]">
          Cobrar
        </ButtonLink>
      }
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <InicioArranque />
        <Link
          href="/flujo-de-caja"
          prefetch
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#E3E3E3] bg-white px-4 py-3.5 hover:bg-[#F1F2F4]"
        >
          <span className="text-[14px] font-medium text-[#1A1A1A]">Finanzas</span>
          <span className="text-[#616161]">›</span>
        </Link>
        <InicioDia
          ventasMonto={data.ventasMontoHoy}
          entradas={data.entradasHoy}
          salidas={data.salidasHoy}
          saldo={data.efectivoEnCaja || data.cajon}
          billeteras={data.billeterasLiquidadas}
          porLiquidar={data.porLiquidarPasarela}
          cxcTotal={data.cxcTotal}
          cxcN={data.cxcN}
        />
      </div>
    </DashboardShell>
  );
}
