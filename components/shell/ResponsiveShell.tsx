'use client';

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GuardaCuenta } from '@/components/dashboard/guarda-cuenta';
import { useCristal } from '@/lib/shell/use-cristal';
import { useShellMode } from '@/lib/shell/use-shell-mode';
import { useSubtitulo } from '@/lib/shell/use-subtitulo';
import { AppTabBar } from '@/components/shell/app/AppDock';
import { AppTopBar } from '@/components/shell/app/AppTopBar';
import { PcSidebar } from '@/components/shell/pc/PcSidebar';
import { PcTopBar } from '@/components/shell/pc/PcTopBar';

const PREFETCH = [
  '/',
  '/pos',
  '/pedidos',
  '/productos',
  '/serie',
  '/cuentas',
  '/flujo-de-caja',
  '/flujo-de-caja/movimientos',
  '/flujo-de-caja/cuentas/efectivo',
  '/flujo-de-caja/cuentas/bcp',
  '/flujo-de-caja/cuentas/bbva',
  '/flujo-de-caja/cuentas/interbank',
  '/flujo-de-caja/por-liquidar',
  '/flujo-de-caja/comisiones',
  '/flujo-de-caja/finanzas',
  '/arqueo',
  '/ajustes',
];

/**
 * Shell Admin híbrido: un chrome por breakpoint (PC o App).
 * Mismo título/acción/datos; no duplica árboles al ampliar la ventana.
 */
export function ResponsiveShell({
  title,
  action,
  children,
  fill = false,
  showHeader = true,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  fill?: boolean;
  showHeader?: boolean;
}) {
  const subtitle = useSubtitulo();
  const router = useRouter();
  const mode = useShellMode();
  const isPc = mode === 'pc';
  useCristal();

  useEffect(() => {
    for (const href of PREFETCH) {
      try {
        router.prefetch(href);
      } catch {
        /* ignore */
      }
    }
  }, [router]);

  return (
    <GuardaCuenta>
      <div
        className={`shell-root flex font-sans text-foreground ${
          fill ? 'h-dvh overflow-hidden' : 'min-h-screen'
        }`}
        data-shell-mode={mode}
      >
        {isPc ? <PcSidebar /> : null}

        <div
          className={`flex min-w-0 flex-1 flex-col ${
            isPc ? '' : 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]'
          } ${fill ? 'min-h-0' : ''}`}
        >
          {showHeader ? (
            isPc ? (
              <PcTopBar title={title} subtitle={subtitle} action={action} />
            ) : (
              <AppTopBar title={title} subtitle={subtitle} action={action} />
            )
          ) : null}

          <main
            className={`w-full flex-1 px-4 py-4 md:px-5 md:py-5 ${
              fill ? 'flex min-h-0 flex-col' : ''
            }`}
          >
            {children}
          </main>
        </div>

        {!isPc ? <AppTabBar /> : null}
      </div>
    </GuardaCuenta>
  );
}
