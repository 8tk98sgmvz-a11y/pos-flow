/** Adaptador App (dock) ← admin-nav (fuente única). */

import { ADMIN_NAV, type AdminIcon } from './admin-nav';

export type AppDockLink = {
  id: string;
  name: string;
  href: string;
  icon: AdminIcon;
};

export const APP_DOCK_ITEMS: AppDockLink[] = ADMIN_NAV.filter((i) => i.dock).map((i) => ({
  id: i.id,
  name: i.name,
  href: i.href,
  icon: i.icon,
}));

export const APP_ACCOUNT_HREF = '/ajustes';
