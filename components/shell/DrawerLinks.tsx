'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DRAWER_MAIN, drawerActivo, filtrarDrawer, type DrawerNode } from '@/lib/shell/drawer-menu';

function RowLink({
  item,
  path,
  search,
  onNavigate,
  nested,
}: {
  item: { id: string; label: string; href?: string; match?: string[] };
  path: string;
  search: string;
  onNavigate: () => void;
  nested?: boolean;
}) {
  const activo = drawerActivo(path, item, search);
  const base = nested ? 'pl-8' : 'px-3';

  if (!item.href) return null;

  return (
    <Link
      href={item.href}
      prefetch
      onClick={() => {
        onNavigate();
      }}
      className={`flex h-10 items-center gap-2 rounded-xl ${base} pr-3 text-[13px] transition-colors ${
        activo ? 'shop-drawer-link-active font-medium' : 'shop-drawer-link'
      }`}
    >
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </Link>
  );
}

function ProductosBlock({
  node,
  path,
  search,
  onNavigate,
  forceOpen,
}: {
  node: DrawerNode;
  path: string;
  search: string;
  onNavigate: () => void;
  forceOpen?: boolean;
}) {
  const kids = (node.children || []).filter((c) => c.href);
  const hijoActivo = kids.some((c) => drawerActivo(path, c, search));
  const [abierto, setAbierto] = useState(hijoActivo || !!forceOpen);

  useEffect(() => {
    if (hijoActivo || forceOpen) setAbierto(true);
  }, [hijoActivo, forceOpen]);

  if (!kids.length) return null;

  return (
    <div>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className={`flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[13px] ${
          hijoActivo ? 'text-white' : 'shop-drawer-link'
        }`}
        aria-expanded={abierto}
      >
        <span className="min-w-0 flex-1 truncate font-medium">{node.label}</span>
        <span className="text-[11px] text-white/50">{abierto ? '⌃' : '⌄'}</span>
      </button>
      {abierto ? (
        <div className="mb-1 ml-3 space-y-0.5 border-l border-white/10">
          {kids.map((c) => (
            <RowLink key={c.id} item={c} path={path} search={search} onNavigate={onNavigate} nested />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function DrawerLinks({ q, onNavigate }: { q: string; onNavigate: () => void }) {
  const path = usePathname();
  const search = useSearchParams().toString();
  const nodes = filtrarDrawer(DRAWER_MAIN, q).map((n) =>
    n.children ? { ...n, children: n.children.filter((c) => c.href) } : n
  );
  const buscando = q.trim().length > 0;

  return (
    <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-2">
      {nodes.map((n) =>
        n.children?.length ? (
          <ProductosBlock
            key={n.id}
            node={n}
            path={path}
            search={search}
            onNavigate={onNavigate}
            forceOpen={buscando}
          />
        ) : n.href ? (
          <RowLink key={n.id} item={n} path={path} search={search} onNavigate={onNavigate} />
        ) : null
      )}
      {!nodes.some((n) => n.href || n.children?.some((c) => c.href)) ? (
        <p className="px-3 py-4 text-[13px] text-white/45">Sin resultados</p>
      ) : null}
    </nav>
  );
}
