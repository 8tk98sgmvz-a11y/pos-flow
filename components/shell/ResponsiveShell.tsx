'use client';

import type { ReactNode } from 'react';
import { GuardaCuenta } from '@/components/dashboard/guarda-cuenta';
import { useCristal } from '@/lib/shell/use-cristal';
import { useSubtitulo } from '@/lib/shell/use-subtitulo';
import { AppDock } from '@/components/shell/app/AppDock';
import { AppTopBar } from '@/components/shell/app/AppTopBar';
import { PcSidebar } from '@/components/shell/pc/PcSidebar';
import { PcTopBar } from '@/components/shell/pc/PcTopBar';

/**
 * Shell híbrido: chrome PC y App aislados en componentes distintos.
 * Datos/sesión/APIs compartidos vía GuardaCuenta; layout sin solapes al resize.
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
  useCristal();

  return (
    <GuardaCuenta>
      <div
        className={`shell-root flex font-sans text-foreground ${
          fill ? 'h-dvh overflow-hidden' : 'min-h-screen'
        }`}
      >
        {/* PC only */}
        <PcSidebar />

        <div
          className={`flex min-w-0 flex-1 flex-col ${
            /* reserva isla App; en md+ no hay dock */
            'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0'
          } ${fill ? 'min-h-0' : ''}`}
        >
          {showHeader ? (
            <>
              <AppTopBar title={title} subtitle={subtitle} action={action} />
              <PcTopBar title={title} subtitle={subtitle} action={action} />
            </>
          ) : null}

          <main
            className={`w-full flex-1 px-4 py-4 md:px-5 md:py-5 ${
              fill ? 'flex min-h-0 flex-col' : ''
            }`}
          >
            {children}
          </main>
        </div>

        {/* App only */}
        <AppDock />
      </div>
    </GuardaCuenta>
  );
}
