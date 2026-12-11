'use client';

import { AppDrawer } from './AppDrawer';
import { useDrawer } from './use-drawer';

/** Escucha openDrawer() desde el dock móvil aunque no haya AppHeader. */
export function DrawerHost() {
  const drawer = useDrawer();
  return <AppDrawer open={drawer.open} onClose={drawer.close} />;
}
