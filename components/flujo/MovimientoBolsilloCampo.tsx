'use client';

import type { CanalGasto } from '@/lib/caja';
import { bolsilloDe } from '@/lib/flujo/bolsillos';
import { BolsilloIcon } from './BolsilloIcon';

export function MovimientoBolsilloCampo({
  value,
  onAbrir,
}: {
  value: CanalGasto | '';
  onAbrir: () => void;
}) {
  const b = value ? bolsilloDe(value) : null;

  return (
    <label className="block">
      <span className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-muted">Cuenta</span>
      <button
        type="button"
        onClick={onAbrir}
        className={`glass-field bolsillo-campo flex h-12 w-full items-center gap-3 px-3 text-left outline-none ${b?.fila || ''}`}
      >
        {value ? <BolsilloIcon id={value} size="sm" /> : null}
        <span className={`min-w-0 flex-1 truncate text-[15px] font-medium tracking-wide ${value ? 'text-foreground' : 'text-muted'}`}>
          {b?.label || 'Elige una cuenta'}
        </span>
        <span aria-hidden className="text-[18px] leading-none text-muted">
          ⌄
        </span>
      </button>
    </label>
  );
}
