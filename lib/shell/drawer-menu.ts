/** Cajón App ← mismos destinos Admin (Shopify). */

import { ADMIN_AJUSTES_LINKS, ADMIN_FINANZAS_LINKS, ADMIN_NAV, ADMIN_PRODUCTOS_LINKS } from './admin-nav';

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
  ...ADMIN_NAV.filter((i) => !['productos', 'finanzas', 'ajustes'].includes(i.id)).map((i) => ({
    id: i.id,
    label: i.name,
    href: i.href,
    match: i.match,
  })),
  {
    id: 'productos',
    label: 'Productos',
    children: [
      { id: 'productos-hub', label: 'Productos', href: '/productos' },
      ...ADMIN_PRODUCTOS_LINKS.map((l) => ({ id: l.id, label: l.label, href: l.href })),
    ],
  },
  {
    id: 'finanzas',
    label: 'Finanzas',
    children: [
      { id: 'finanzas-hub', label: 'Finanzas', href: '/flujo-de-caja/finanzas' },
      ...ADMIN_FINANZAS_LINKS.map((l) => ({ id: l.id, label: l.label, href: l.href })),
    ],
  },
  {
    id: 'ajustes',
    label: 'Ajustes',
    children: [
      { id: 'ajustes-home', label: 'Ajustes', href: '/ajustes' },
      ...ADMIN_AJUSTES_LINKS.map((l) => ({ id: `ajuste-${l.id}`, label: l.label, href: l.href })),
    ],
  },
];

function queryCoincide(query: string, search: string) {
  const want = new URLSearchParams(query);
  const got = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const [k, v] of want.entries()) {
    if (got.get(k) !== v) return false;
  }
  return true;
}

/** `search` es `useSearchParams().toString()` para distinguir ?seccion y ?tab. */
export function drawerActivo(path: string, item: DrawerLink, search = '') {
  if (!item.href) return false;
  const [base, query] = item.href.split('?');
  if (query) {
    if (path !== base && !(base === '/cuentas' && path.startsWith('/cuentas-por-'))) return false;
    return queryCoincide(query, search);
  }
  if (base === '/') return path === '/';
  if (base === '/ajustes') return path === '/ajustes' && !new URLSearchParams(search).get('seccion');
  if (item.match?.some((m) => path === m || path.startsWith(`${m}/`))) return true;
  if (base === '/cuentas') {
    return path === '/cuentas' || path.startsWith('/cuentas-por-');
  }
  if (base === '/flujo-de-caja/finanzas') {
    return path === '/flujo-de-caja/finanzas';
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
