'use client';

import type { ReactNode } from 'react';
import { GlassNavBar, Text } from '@/components/ui';
import { openDrawer } from '@/lib/shell/drawer-bus';

/** Header exclusivo App: menú hamburguesa; oculto en escritorio. */
export function AppTopBar({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div data-shell="app" className="contents">
      <GlassNavBar
        as="header"
        edge="top"
        className="app-shell-topbar sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2.5 px-3 md:hidden"
      >
        <button
          type="button"
          aria-label="Abrir menú"
          onClick={() => openDrawer()}
          className="glass-button flex h-9 w-9 shrink-0 items-center justify-center rounded-xl px-0"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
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
