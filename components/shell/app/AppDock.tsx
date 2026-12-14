'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { APP_ACCOUNT_HREF, APP_DOCK_ITEMS } from '@/lib/shell/app-nav';
import { closeDrawer, onDrawerClose, onDrawerOpen, openDrawer } from '@/lib/shell/drawer-bus';
import { rutaActiva } from '@/lib/shell/nav-routes';
import { openSearch } from '@/lib/shell/search-bus';
import { navIcon } from '@/components/shell/nav-icons';

function MenuIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="11" cy="11" r="6.5" />
      <path strokeLinecap="round" d="M16.5 16.5L21 21" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 1116 0" />
    </svg>
  );
}

/** Barra inferior de la app (pestañas). No se muestra en PC. */
export function AppTabBar() {
  const path = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    const stopOpen = onDrawerOpen(() => setMenuAbierto(true));
    const stopClose = onDrawerClose(() => setMenuAbierto(false));
    return () => {
      stopOpen();
      stopClose();
    };
  }, []);

  useEffect(() => {
    setMenuAbierto(false);
  }, [path]);

  return (
    <nav
      data-shell="app"
      aria-label="Principal móvil"
      className="app-shell-dock nav-dock fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.55rem,env(safe-area-inset-bottom))]"
    >
      <div className="nav-dock-inner flex w-full max-w-md items-center gap-2">
        <button type="button" aria-label="Buscar" onClick={() => openSearch()} className="nav-dock-circle shrink-0">
          <SearchIcon />
        </button>

        <div className="nav-pill-bar flex min-w-0 flex-1 items-stretch gap-0.5">
          {APP_DOCK_ITEMS.map((item) => {
            const activo = rutaActiva(path, item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch
                aria-label={item.name}
                aria-current={activo ? 'page' : undefined}
                className={`nav-pill-item flex h-10 min-w-0 flex-1 items-center justify-center ${
                  activo ? 'nav-pill-item-activa' : ''
                }`}
              >
                <span className="[&_svg]:h-5 [&_svg]:w-5">{navIcon(item.icon)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Menú"
            aria-pressed={menuAbierto}
            onClick={() => (menuAbierto ? closeDrawer() : openDrawer())}
            className={`nav-pill-item flex h-10 min-w-0 flex-1 items-center justify-center ${
              menuAbierto ? 'nav-pill-item-activa' : ''
            }`}
          >
            <MenuIcon />
          </button>
        </div>

        <Link
          href={APP_ACCOUNT_HREF}
          prefetch
          aria-label="Cuenta"
          aria-current={rutaActiva(path, APP_ACCOUNT_HREF) ? 'page' : undefined}
          className={`nav-dock-circle shrink-0 ${
            rutaActiva(path, APP_ACCOUNT_HREF) ? 'bg-[#F1F2F4]' : ''
          }`}
        >
          <UserIcon />
        </Link>
      </div>
    </nav>
  );
}

/** Mismo componente: el dock y la tab bar son una sola pieza. */
export const AppDock = AppTabBar;
