'use client';

import type { ReactNode } from 'react';

export function CuentasSheet({
  titulo,
  sub,
  onCerrar,
  children,
}: {
  titulo: string;
  sub: string;
  onCerrar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-3 sm:items-center">
      <button type="button" aria-label="Cerrar" className="absolute inset-0" onClick={onCerrar} />
      <div className="glass-card relative z-10 w-full max-w-md space-y-4 overflow-hidden p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[17px] font-medium text-foreground">{titulo}</p>
            <p className="mt-1 text-[13px] text-muted">{sub}</p>
          </div>
          <button type="button" onClick={onCerrar} className="glass-button h-8 w-8 px-0 text-lg leading-none">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
