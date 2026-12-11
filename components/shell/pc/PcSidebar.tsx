'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PC_NAV_PRIMARY, PC_NAV_SECONDARY } from '@/lib/shell/pc-nav';
import { rutaActiva } from '@/lib/shell/nav-routes';
import { navIcon } from '@/components/shell/nav-icons';

/** Barra lateral exclusiva de escritorio. No se monta visualmente en App. */
export function PcSidebar() {
  const path = usePathname();

  return (
    <aside
      data-shell="pc"
      aria-label="Navegación escritorio"
      className="pc-shell-sidebar hidden w-56 shrink-0 flex-col border-r border-[#E3E3E3] bg-white md:flex"
    >
      <div className="flex h-14 items-center border-b border-[#E3E3E3] px-4">
        <p className="text-[13px] font-semibold tracking-[-0.02em] text-[#1A1A1A]">
          POS <span className="text-[#616161]">Flow</span>
        </p>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2">
        <div className="space-y-0.5">
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#616161]">
            Principal
          </p>
          {PC_NAV_PRIMARY.map((item) => {
            const activo = rutaActiva(path, item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch
                className={`flex h-9 items-center gap-2.5 rounded-xl px-3 text-[13px] ${
                  activo
                    ? 'bg-[#1A1A1A] font-medium text-white'
                    : 'text-[#616161] hover:bg-[#F1F2F4] hover:text-[#1A1A1A]'
                }`}
              >
                <span className="shrink-0 [&_svg]:h-5 [&_svg]:w-5">{navIcon(item.icon)}</span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
        <div className="space-y-0.5 border-t border-[#E3E3E3] pt-3">
          <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#616161]">Más</p>
          {PC_NAV_SECONDARY.map((item) => {
            const activo = rutaActiva(path, item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch
                className={`flex h-9 items-center gap-2.5 rounded-xl px-3 text-[13px] ${
                  activo
                    ? 'bg-[#F1F2F4] font-medium text-[#1A1A1A]'
                    : 'text-[#616161] hover:bg-[#F1F2F4] hover:text-[#1A1A1A]'
                }`}
              >
                <span className="shrink-0 [&_svg]:h-5 [&_svg]:w-5">{navIcon(item.icon)}</span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
