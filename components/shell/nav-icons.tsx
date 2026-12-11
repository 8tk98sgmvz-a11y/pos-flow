import type { ReactNode } from 'react';
import { Icons } from '@/components/dashboard/icons';

const MAP = {
  home: <Icons.Home />,
  pos: <Icons.Monitor />,
  productos: <Icons.Hash />,
  caja: <Icons.Flow />,
  pedidos: <Icons.Store />,
  arqueo: <Icons.Eye />,
  cuentas: <Icons.Book />,
  reportes: <Icons.TrendingUp />,
  ajustes: <Icons.Gear />,
} as const;

export type NavIconId = keyof typeof MAP;

export function navIcon(id: NavIconId): ReactNode {
  return MAP[id];
}
