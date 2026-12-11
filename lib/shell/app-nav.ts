/** Navegación SOLO App (móvil / isla). Cambiar aquí no afecta PC. */

export type AppDockLink = {
  id: string;
  name: string;
  href: string;
  icon: 'home' | 'pos' | 'productos';
};

/** Cápsula inferior: Inicio · Pedidos/POS · Productos (+ Menú aparte en el dock). */
export const APP_DOCK_ITEMS: AppDockLink[] = [
  { id: 'inicio', name: 'Inicio', href: '/', icon: 'home' },
  { id: 'pedidos', name: 'Pedidos', href: '/pos', icon: 'pos' },
  { id: 'productos', name: 'Productos', href: '/serie', icon: 'productos' },
];

export const APP_ACCOUNT_HREF = '/ajustes';
