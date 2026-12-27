/**
 * Fuente única de navegación Admin (Shopify Admin).
 * PC y App solo cambian la presentación; las rutas y el dominio son las mismas.
 */

export type AdminIcon =
  | 'home'
  | 'pos'
  | 'pedidos'
  | 'productos'
  | 'cuentas'
  | 'finanzas'
  | 'caja'
  | 'arqueo'
  | 'ajustes';

export type AdminNavItem = {
  id: string;
  name: string;
  href: string;
  icon: AdminIcon;
  /** Si true, va al pie del sidebar PC (Ajustes). */
  footer?: boolean;
  /** Ítems del dock móvil principal. */
  dock?: boolean;
  match?: string[];
};

/** Orden Shopify: Inicio · Pedidos · Productos · Clientes · Finanzas · POS · Ajustes */
export const ADMIN_NAV: AdminNavItem[] = [
  { id: 'inicio', name: 'Inicio', href: '/', icon: 'home', dock: true },
  {
    id: 'pedidos',
    name: 'Pedidos',
    href: '/pedidos',
    icon: 'pedidos',
    dock: true,
    match: ['/pedidos'],
  },
  {
    id: 'productos',
    name: 'Productos',
    href: '/productos',
    icon: 'productos',
    dock: true,
    match: ['/productos', '/serie', '/transferencias', '/escanear-inventario', '/tarjetas-regalo', '/descuentos', '/codigos', '/kardex', '/reposicion'],
  },
  {
    id: 'clientes',
    name: 'Clientes',
    href: '/cuentas?tab=cobrar',
    icon: 'cuentas',
    match: ['/cuentas', '/cuentas-por-cobrar', '/cuentas-por-pagar'],
  },
  {
    id: 'finanzas',
    name: 'Finanzas',
    href: '/flujo-de-caja/finanzas',
    icon: 'finanzas',
    match: ['/flujo-de-caja/finanzas', '/flujo-de-caja', '/arqueo', '/reportes'],
  },
  {
    id: 'pos',
    name: 'POS / Caja',
    href: '/pos',
    icon: 'pos',
    match: ['/pos'],
  },
  { id: 'ajustes', name: 'Ajustes', href: '/ajustes', icon: 'ajustes', footer: true },
];

export const ADMIN_PRODUCTOS_LINKS = [
  { id: 'inventario', label: 'Inventario / Series', href: '/serie' },
  { id: 'transferencias', label: 'Transferencias', href: '/transferencias' },
  { id: 'escanear', label: 'Escanear / Carga rápida', href: '/escanear-inventario' },
  { id: 'tarjetas', label: 'Tarjetas de regalo', href: '/tarjetas-regalo' },
  { id: 'descuentos', label: 'Descuentos', href: '/descuentos' },
  { id: 'etiquetas', label: 'Etiquetas', href: '/etiquetas' },
  { id: 'codigos', label: 'Códigos y etiquetas', href: '/codigos' },
  { id: 'kardex', label: 'Kardex', href: '/kardex' },
  { id: 'reposicion', label: 'Stock mínimo', href: '/reposicion' },
] as const;

export const ADMIN_FINANZAS_LINKS = [
  { id: 'flujo', label: 'Flujo de Caja', href: '/flujo-de-caja' },
  { id: 'movimientos', label: 'Movimientos', href: '/flujo-de-caja/movimientos' },
  { id: 'arqueo', label: 'Arqueo', href: '/arqueo' },
  { id: 'resultados', label: 'Resultados', href: '/flujo-de-caja/finanzas/resultados' },
  { id: 'margen', label: 'Margen de Contribución', href: '/flujo-de-caja/finanzas/margen' },
  { id: 'equilibrio', label: 'Punto de Equilibrio', href: '/flujo-de-caja/finanzas/equilibrio' },
  { id: 'ratios', label: 'Ratios', href: '/flujo-de-caja/finanzas/ratios' },
  { id: 'inventario', label: 'Inventario', href: '/flujo-de-caja/finanzas/inventario' },
] as const;

/** Subsecciones de Ajustes. El query `seccion` tiene que existir en la página. */
export const ADMIN_AJUSTES_LINKS = [
  { id: 'negocio', label: 'Negocio', href: '/ajustes?seccion=negocio' },
  { id: 'cuentas', label: 'Cuentas de cobro', href: '/ajustes?seccion=cuentas' },
  { id: 'pasarelas', label: 'Pasarelas', href: '/ajustes?seccion=pasarelas' },
  { id: 'equipo', label: 'Equipo y roles', href: '/ajustes?seccion=equipo' },
  { id: 'ubicaciones', label: 'Ubicaciones', href: '/ajustes?seccion=ubicaciones' },
  { id: 'caja', label: 'Caja y cuadre', href: '/ajustes?seccion=caja' },
  { id: 'apariencia', label: 'Preferencias', href: '/ajustes?seccion=apariencia' },
  { id: 'cuenta', label: 'Cuenta y sesión', href: '/ajustes?seccion=cuenta' },
] as const;
