/** Navegación SOLO PC (escritorio). Cambiar aquí no afecta App. */

export type PcNavLink = {
  id: string;
  name: string;
  href: string;
  icon: 'home' | 'pos' | 'productos' | 'caja' | 'pedidos' | 'arqueo' | 'cuentas' | 'reportes' | 'ajustes';
};

export const PC_NAV_PRIMARY: PcNavLink[] = [
  { id: 'inicio', name: 'Inicio', href: '/', icon: 'home' },
  { id: 'pos', name: 'POS', href: '/pos', icon: 'pos' },
  { id: 'productos', name: 'Productos', href: '/serie', icon: 'productos' },
  { id: 'caja', name: 'Flujo de Caja', href: '/flujo-de-caja', icon: 'caja' },
];

export const PC_NAV_SECONDARY: PcNavLink[] = [
  { id: 'pedidos', name: 'Pedidos', href: '/pedidos', icon: 'pedidos' },
  { id: 'arqueo', name: 'Arqueo', href: '/arqueo', icon: 'arqueo' },
  { id: 'cuentas', name: 'Clientes', href: '/cuentas', icon: 'cuentas' },
  { id: 'reportes', name: 'Reportes', href: '/reportes', icon: 'reportes' },
  { id: 'ajustes', name: 'Ajustes', href: '/ajustes', icon: 'ajustes' },
];
