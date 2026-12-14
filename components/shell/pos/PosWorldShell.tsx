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
        <header className="shrink-0 border-b border-[#D0D5DD] bg-white">
          <div className="flex h-12 items-center gap-2 px-3 md:h-14 md:px-5">
            <Link
              href="/"
              prefetch
              className="shrink-0 text-[13px] font-semibold tracking-[-0.02em] text-[#1A1A1A]"
            >
              POS <span className="text-[#616161]">Flow</span>
            </Link>
            <UbicacionSelect />
            <button
              type="button"
              onClick={() => openSearch()}
              className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E3E3E3] bg-[#F6F6F7] text-[#616161] md:ml-0 md:w-auto md:max-w-xs md:flex-1 md:justify-start md:gap-2 md:px-3"
              aria-label="Buscar producto o IMEI"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="hidden truncate text-[12px] md:inline">Buscar producto / IMEI…</span>
            </button>
            <div className="hidden items-center gap-2 md:flex">
              <CajaStatusChip />
              <Link
                href="/flujo-de-caja"
                prefetch
                className="inline-flex h-9 items-center rounded-xl bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#1A1A1A]"
              >
                Ingreso
              </Link>
              <Link
                href="/arqueo"
                prefetch
                className="inline-flex h-9 items-center rounded-xl bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#1A1A1A]"
              >
                Arqueo
              </Link>
              {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
              <Link
                href="/"
                prefetch
                className="inline-flex h-9 items-center rounded-xl px-2 text-[12px] font-medium text-[#616161] hover:text-[#1A1A1A]"
              >
                Admin
              </Link>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto px-3 pb-2.5 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
            <CajaStatusChip compact />
            <Link
              href="/flujo-de-caja"
              prefetch
              className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#1A1A1A]"
            >
              Ingreso
            </Link>
            <Link
              href="/arqueo"
              prefetch
              className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#1A1A1A]"
            >
              Arqueo
            </Link>
            {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
            <Link
              href="/"
              prefetch
              className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#616161]"
            >
              Admin
            </Link>
          </div>
        </header>
        {toast}
        <main className="min-h-0 flex-1 overflow-y-auto px-3 py-3 md:px-5 md:py-4">{children}</main>
      </div>
    </GuardaCuenta>
  );
}
