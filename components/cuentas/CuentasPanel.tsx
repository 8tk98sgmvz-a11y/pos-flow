'use client';

import type { ReactNode } from 'react';
import { CuentasResumen } from './CuentasResumen';

export function CuentasPanel({
  total,
  meta,
  vacio,
  empty,
  onNueva,
  children,
}: {
  total: string;
  meta: string;
  vacio: string;
  empty: boolean;
  onNueva: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <CuentasResumen total={total} meta={meta} onNueva={onNueva} />
      <div className="mt-2.5 flex flex-col gap-1.5">
        {empty ? <p className="px-1 py-6 text-center text-[12px] text-muted">{vacio}</p> : children}
      </div>
    </>
  );
}
