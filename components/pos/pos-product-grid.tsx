import type { ReactNode } from 'react';

export function PosProductGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">{children}</div>;
}
