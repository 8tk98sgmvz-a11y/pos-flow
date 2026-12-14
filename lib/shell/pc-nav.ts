/** Adaptador PC ← admin-nav (fuente única). */

import { ADMIN_NAV, type AdminIcon, type AdminNavItem } from './admin-nav';

export type PcNavLink = {
  id: string;
  name: string;
  href: string;
  icon: AdminIcon;
};

function toPc(item: AdminNavItem): PcNavLink {
  return { id: item.id, name: item.name, href: item.href.split('?')[0] === '/cuentas' ? '/cuentas?tab=cobrar' : item.href, icon: item.icon };
}

export const PC_NAV_PRIMARY: PcNavLink[] = ADMIN_NAV.filter((i) => !i.footer).map(toPc);

export const PC_NAV_SECONDARY: PcNavLink[] = ADMIN_NAV.filter((i) => i.footer).map(toPc);
