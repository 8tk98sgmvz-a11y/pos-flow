'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ErrorBoundary } from './error-boundary';

/** Aísla fallos por ruta sin remontar toda la UI (evita flash negro al navegar). */
export function RouteBoundary({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <ErrorBoundary resetKey={path}>{children}</ErrorBoundary>;
}
