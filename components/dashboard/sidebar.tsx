'use client';

import { usePathname } from 'next/navigation';
import { Button, ButtonLink, GlassNavBar } from '@/components/ui';
import { cerrarSesionLocal } from '@/lib/centro/sesion';
import { Icons } from './icons';
import { menuActivo, menuItems } from './nav-items';

export function Sidebar() {
  const path = usePathname();

  return (
    <GlassNavBar as="aside" edge="start" className="w-56 hidden md:flex min-h-0 flex-col justify-between overflow-y-auto">
      <div>
        <div className="px-4 h-16 flex items-center border-b border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))]">
          <p className="text-footnote font-semibold tracking-wide">
            RETAIL <span className="text-primary">OS</span>
          </p>
        </div>
        <nav className="p-2 space-y-0.5">
          {menuItems.map((item) => {
            const isActive = menuActivo(path, item.href);
            return (
              <ButtonLink
                key={item.href}
                href={item.href}
                variant={isActive ? 'secondary' : 'ghost'}
                className={`w-full justify-start gap-2.5 h-11 px-3 text-body ${
                  isActive ? 'text-foreground' : 'text-muted'
                }`}
              >
                <span className={`shrink-0 ${isActive ? 'text-white' : 'text-subtle'}`}>{item.icon}</span>
                <span className="truncate">{item.name}</span>
              </ButtonLink>
            );
          })}
        </nav>
      </div>
      <div className="p-2 border-t border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] space-y-0.5">
        <ButtonLink
          href="/ajustes"
          variant={path === '/ajustes' ? 'secondary' : 'ghost'}
          className={`w-full justify-start gap-2.5 h-11 px-3 text-body ${
            path === '/ajustes' ? 'text-foreground' : 'text-muted'
          }`}
        >
          <span className={path === '/ajustes' ? 'text-white' : 'text-subtle'}>
            <Icons.Gear />
          </span>
          Ajustes
        </ButtonLink>
        <Button
          variant="ghost"
          className="w-full h-11 text-body text-muted"
          onClick={() => {
            void cerrarSesionLocal().then(() => {
              window.location.href = '/login';
            });
          }}
        >
          Salir
        </Button>
      </div>
    </GlassNavBar>
  );
}
