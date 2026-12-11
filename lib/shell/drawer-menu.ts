/** Cajón orden Shopify híbrido: operación física + canal digital. */

export type DrawerLink = {
  id: string;
  label: string;
  href?: string;
  match?: string[];
};

export type DrawerNode = DrawerLink & {
  children?: DrawerLink[];
};

export const DRAWER_MAIN: DrawerNode[] = [
  { id: 'inicio', label: 'Inicio', href: '/' },
  {
    id: 'caja',
    label: 'Flujo de Caja',
    href: '/flujo-de-caja',
    match: ['/flujo-de-caja', '/arqueo'],
  },
  {
    id: 'finanzas',
    label: 'Finanzas',
    href: '/flujo-de-caja/finanzas',
    match: ['/flujo-de-caja/finanzas'],
  },
  {
    id: 'pedidos',
    label: 'Pedidos',
    href: '/pedidos',
    match: ['/pedidos'],
  },
  {
    id: 'pos',
    label: 'POS',
    href: '/pos',
    match: ['/pos'],
  },
  {
    id: 'productos',
    label: 'Productos',
    children: [
      { id: 'inventario', label: 'Inventario', href: '/serie', match: ['/serie'] },
      {
        id: 'ordenes-compra',
        label: 'Órdenes de compra',
        href: '/serie?ingreso=1',
        match: ['/serie'],
      },
      { id: 'transferencias', label: 'Transferencias', href: '/transferencias' },
      {
        id: 'escanear',
        label: 'Escanear inventario',
        href: '/escanear-inventario',
        match: ['/escanear-inventario'],
      },
      { id: 'tarjetas-regalo', label: 'Tarjetas de regalo', href: '/tarjetas-regalo' },
    ],
  },
  { id: 'clientes', label: 'Clientes', href: '/cuentas' },
  { id: 'descuentos', label: 'Descuentos', href: '/descuentos' },
  { id: 'etiquetas', label: 'Etiquetas', href: '/etiquetas', match: ['/etiquetas'] },
  { id: 'mercados', label: 'Mercados', href: '/ajustes?seccion=mercados' },
  { id: 'pasarelas', label: 'Pasarelas', href: '/ajustes?seccion=pasarelas' },
  { id: 'notificaciones', label: 'Notificaciones', href: '/ajustes?seccion=notificaciones' },
  { id: 'cuentas-cobro', label: 'Cuentas', href: '/ajustes?seccion=cuentas' },
  { id: 'ajustes', label: 'Ajustes', href: '/ajustes' },
];

export function drawerActivo(path: string, item: DrawerLink) {
  if (!item.href) return false;
  const base = item.href.split('?')[0];
  if (base === '/') return path === '/';
  if (item.match?.some((m) => path === m || path.startsWith(`${m}/`))) return true;
  if (base === '/cuentas') {
    return path === '/cuentas' || path.startsWith('/cuentas-por-');
  }
  if (base === '/flujo-de-caja/finanzas') {
    return path === '/flujo-de-caja/finanzas' || path.startsWith('/flujo-de-caja/finanzas/');
  }
  if (base === '/flujo-de-caja') {
    return (
      (path === '/flujo-de-caja' || path.startsWith('/flujo-de-caja/')) &&
      !path.startsWith('/flujo-de-caja/finanzas')
    );
  }
  return path === base || path.startsWith(`${base}/`);
}

export function filtrarDrawer(nodes: DrawerNode[], q: string): DrawerNode[] {
  const s = q.trim().toLowerCase();
  if (!s) return nodes;
  return nodes
    .map((n) => {
      const self = n.label.toLowerCase().includes(s);
      const kids = (n.children || []).filter((c) => c.label.toLowerCase().includes(s));
      if (self || kids.length) {
        return kids.length ? { ...n, children: kids } : { ...n, children: n.children };
      }
      return null;
    })
    .filter(Boolean) as DrawerNode[];
}
