import type { ReactNode } from 'react';

/** Flujo natural: productos arriba, cobro debajo. En escritorio, cobro a la derecha. */
export function PosWorkspace({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">{children}</div>;
}
