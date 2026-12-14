'use client';

import type { ReactNode } from 'react';
import { GlassNavBar, Text } from '@/components/ui';
import { CajaStatusChip, SearchChip } from '@/components/shell/CajaStatusChip';
import { UbicacionSelect } from '@/components/shell/UbicacionSelect';

/** TopBar Admin PC (56px) — ubicación, búsqueda ⌘K, caja. */
export function PcTopBar({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <GlassNavBar
      as="header"
      edge="top"
      data-shell="pc"
      className="pc-shell-topbar sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2.5 bg-white px-5"
    >
      <UbicacionSelect />
      <SearchChip />
      <div className="min-w-0 flex-1">
        <Text as="h1" variant="title" className="truncate text-[18px] font-semibold tracking-[-0.02em]">
          {title}
          {subtitle ? (
            <span className="ml-1.5 text-[12px] font-normal text-[#616161]">· {subtitle}</span>
          ) : null}
        </Text>
      </div>
      <CajaStatusChip />
      {action ? <div className="shrink-0">{action}</div> : null}
    </GlassNavBar>
  );
}
