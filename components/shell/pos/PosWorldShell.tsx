'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { GuardaCuenta } from '@/components/dashboard/guarda-cuenta';
import { CajaStatusChip } from '@/components/shell/CajaStatusChip';
import { UbicacionSelect } from '@/components/shell/UbicacionSelect';
import { openSearch } from '@/lib/shell/search-bus';
import { useCristal } from '@/lib/shell/use-cristal';

/**
 * Mundo 1 — Shopify POS: sin sidebar Admin ni dock administrativo.
 * Solo operación de cobro + sesión de caja.
 */
export function PosWorldShell({
  action,
  children,
  toast,
}: {
  action?: ReactNode;
  children: ReactNode;
  toast?: ReactNode;
}) {
  useCristal();

  return (
    <GuardaCuenta>
      <div className="flex h-dvh flex-col overflow-hidden bg-[#ECEFF3] font-sans text-[#1A1A1A]">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#D0D5DD] bg-white px-3 md:px-5">
          <Link
            href="/"
            prefetch
            className="mr-1 text-[13px] font-semibold tracking-[-0.02em] text-[#1A1A1A]"
          >
            POS <span className="text-[#616161]">Flow</span>
          </Link>
          <UbicacionSelect />
          <button
            type="button"
            onClick={() => openSearch()}
            className="inline-flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#E3E3E3] bg-[#F6F6F7] px-3 text-[12px] text-[#616161] md:max-w-xs"
            aria-label="Buscar producto o IMEI"
          >
            Buscar producto / IMEI…
          </button>
          <CajaStatusChip />
          <Link
            href="/flujo-de-caja"
            prefetch
            className="inline-flex h-9 items-center rounded-xl bg-[#F1F2F4] px-2.5 text-[11px] font-medium text-[#1A1A1A] sm:px-3 sm:text-[12px]"
          >
            Ingreso
          </Link>
          <Link
            href="/arqueo"
            prefetch
            className="inline-flex h-9 items-center rounded-xl bg-[#F1F2F4] px-2.5 text-[11px] font-medium text-[#1A1A1A] sm:px-3 sm:text-[12px]"
          >
            Arqueo
          </Link>
          {action ? <div className="shrink-0">{action}</div> : null}
          <Link
            href="/"
            prefetch
            className="h-9 shrink-0 rounded-xl px-2 text-[12px] font-medium text-[#616161] hover:text-[#1A1A1A]"
          >
            Admin
          </Link>
        </header>
        {toast}
        <main className="min-h-0 flex-1 overflow-y-auto px-3 py-3 md:px-5 md:py-4">{children}</main>
      </div>
    </GuardaCuenta>
  );
}
