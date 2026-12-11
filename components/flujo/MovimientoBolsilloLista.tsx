'use client';

import { useState } from 'react';
import type { CanalGasto } from '@/lib/caja';
import { BOLSILLOS_MOV } from '@/lib/flujo/bolsillos';
import { BolsilloIcon } from './BolsilloIcon';

const VISIBLES = 3;

export function MovimientoBolsilloLista({
  value,
  onElegir,
}: {
  value: CanalGasto;
  onElegir: (id: CanalGasto) => void;
}) {
  const [mas, setMas] = useState(false);
  const lista = mas ? BOLSILLOS_MOV : BOLSILLOS_MOV.slice(0, VISIBLES);
  const hayMas = BOLSILLOS_MOV.length > VISIBLES && !mas;

  return (
    <div>
      <div className="divide-y divide-[#E3E3E3]">
        {lista.map((b) => {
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
      {hayMas ? (
        <button
          type="button"
          onClick={() => setMas(true)}
          className="w-full border-t border-[#E3E3E3] px-4 py-3 text-center text-[13px] font-medium text-[#1A1A1A]"
        >
          Ver más cuentas
        </button>
      ) : null}
    </div>
  );
}
