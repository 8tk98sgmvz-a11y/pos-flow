'use client';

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
        <InicioDia
          ventasMonto={data.ventasMontoHoy}
          entradas={data.entradasHoy}
          salidas={data.salidasHoy}
          saldo={data.saldoDisponible}
          cxcTotal={data.cxcTotal}
          cxcN={data.cxcN}
        />
      </div>
    </DashboardShell>
  );
}
