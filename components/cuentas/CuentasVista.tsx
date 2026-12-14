'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/dashboard-shell';
import { pingLive } from '@/lib/live';
import { CuentasCobrar } from './CuentasCobrar';
import { CuentasMas } from './CuentasMas';
import { CuentasNueva } from './CuentasNueva';
import { CuentasPagar } from './CuentasPagar';
import { CuentasSegmento, type CuentasTab } from './CuentasSegmento';

function tabDe(raw: string | null): CuentasTab {
  return raw === 'pagar' ? 'pagar' : 'cobrar';
}

export function CuentasVista() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = tabDe(params.get('tab'));
  const lado = tab === 'pagar' ? 'cxp' : 'cxc';
  const [nueva, setNueva] = useState(false);

  const setTab = (t: CuentasTab) => {
    router.replace(t === 'pagar' ? '/cuentas?tab=pagar' : '/cuentas?tab=cobrar');
  };

  const abrirNueva = () => setNueva(true);

  return (
    <AppShell title="Clientes" action={<CuentasMas onClick={abrirNueva} />}>
      <div className="mx-auto flex w-full max-w-2xl flex-col">
        <CuentasSegmento tab={tab} onTab={setTab} />
        <div className="mt-2.5">
          {tab === 'pagar' ? (
            <CuentasPagar onNueva={abrirNueva} />
          ) : (
            <CuentasCobrar onNueva={abrirNueva} />
          )}
        </div>
      </div>
      {nueva ? (
        <CuentasNueva
          lado={lado}
          onCerrar={() => setNueva(false)}
          onListo={() => pingLive()}
        />
      ) : null}
    </AppShell>
  );
}
