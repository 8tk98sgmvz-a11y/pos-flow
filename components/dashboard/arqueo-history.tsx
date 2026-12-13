import type { ReactNode } from 'react';
import { ArqueoCard } from './arqueo-card';

export function ArqueoHistory({ empty, children }: { empty: boolean; children: ReactNode }) {
  return (
    <ArqueoCard className="mt-5 max-w-3xl">
      <p className="mb-3 text-[14px] font-semibold tracking-[-0.01em] text-[#1A1A1A]">Cierres anteriores</p>
      {empty && <p className="text-[13px] text-[#616161]">Aún no hay arqueos.</p>}
      {children}
    </ArqueoCard>
  );
}
