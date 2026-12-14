import type { ReactNode } from 'react';
import { Icons } from '@/components/dashboard/icons';
import type { AdminIcon } from '@/lib/shell/admin-nav';

const MAP: Record<AdminIcon, ReactNode> = {
  home: <Icons.Home />,
  pos: <Icons.Monitor />,
  productos: <Icons.Hash />,
  caja: <Icons.Flow />,
  pedidos: <Icons.Store />,
  arqueo: <Icons.Eye />,
  cuentas: <Icons.Book />,
  finanzas: <Icons.TrendingUp />,
  ajustes: <Icons.Gear />,
};

export type NavIconId = AdminIcon;

export function navIcon(id: NavIconId): ReactNode {
  return MAP[id];
}
