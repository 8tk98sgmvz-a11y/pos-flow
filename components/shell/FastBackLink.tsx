'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { irAtras } from '@/lib/shell/fast-nav';

/** Atrás instantáneo: Link prefetch + history.back sin esperar red. */
export function FastBackLink({
  href,
  children,
  className = 'text-[12px] font-medium text-[#616161] hover:text-[#1A1A1A]',
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      prefetch
      className={className}
      onClick={(e) => {
        e.preventDefault();
        irAtras(href);
      }}
    >
      {children}
    </Link>
  );
}
