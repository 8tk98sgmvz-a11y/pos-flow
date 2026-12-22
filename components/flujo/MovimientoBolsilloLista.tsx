'use client';

import type { CanalGasto } from '@/lib/caja';
import { BOLSILLOS_MOV } from '@/lib/flujo/bolsillos';
import { BolsilloIcon } from './BolsilloIcon';

export function MovimientoBolsilloLista({
  value,
  onElegir,
}: {
  value: CanalGasto | '';
  onElegir: (id: CanalGasto) => void;
}) {
  return (
    <div>
      <div className="divide-y divide-[#E3E3E3]">
        {BOLSILLOS_MOV.map((b) => {
          const activo = b.id === value;
          return (
            <button
              key={b.id}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onElegir(b.id);
              }}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${b.fila} ${
                activo ? 'bolsillo-fila-activa' : ''
              }`}
            >
              <BolsilloIcon id={b.id} size="md" />
              <span className="min-w-0 flex-1 text-[15px] font-medium tracking-[-0.01em] text-[#1A1A1A]">
                {b.label}
              </span>
              {activo ? (
                <span className="text-[13px] font-semibold text-[#008060]">✓</span>
              ) : (
                <span className="text-[16px] text-[#616161]">›</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
