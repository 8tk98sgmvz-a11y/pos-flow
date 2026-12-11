'use client';

import type { ReactNode } from 'react';
import { GlassNavBar, Text } from '@/components/ui';

/** Header exclusivo PC: sin hamburguesa ni controles de la isla. */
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
    <div data-shell="pc" className="contents">
      <GlassNavBar
        as="header"
        edge="top"
        className="pc-shell-topbar sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-2.5 px-5 md:flex"
      >
        <div className="min-w-0 flex-1">
          <Text as="h1" variant="title" className="truncate text-[20px] font-semibold tracking-[-0.02em]">
            {title}
            {subtitle ? (
              <span className="ml-1.5 text-[12px] font-normal text-[#616161]">· {subtitle}</span>
            ) : null}
          </Text>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </GlassNavBar>
    </div>
  );
}
