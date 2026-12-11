import type { ReactNode } from 'react';
import { PC_NAV_PRIMARY, PC_NAV_SECONDARY } from '@/lib/shell/pc-nav';
import { rutaActiva } from '@/lib/shell/nav-routes';
import { navIcon } from '@/components/shell/nav-icons';

export type MenuItem = { name: string; icon: ReactNode; href: string };

/**
 * Compat para sidebars legacy (escritorio).
 * Fuente de verdad PC: lib/shell/pc-nav.ts
 * Fuente de verdad App: lib/shell/app-nav.ts (AppDock)
 */
export const menuItems: MenuItem[] = PC_NAV_PRIMARY.map((i) => ({
  name: i.name,
  href: i.href,
  icon: navIcon(i.icon),
}));

export const menuSecundario: MenuItem[] = PC_NAV_SECONDARY.map((i) => ({
  name: i.name,
  href: i.href,
  icon: navIcon(i.icon),
}));

export function menuActivo(path: string, href: string) {
  return rutaActiva(path, href);
}
