'use client';

import { feedbackToque, prepararFeedback } from '@/lib/feedback';
import { guardarUbicacion, useUbicacion, type UbicacionActiva } from '@/lib/shell/ubicacion';

const LUGARES: UbicacionActiva[] = ['Tienda', 'Almacén'];

/** Selector real de ubicación. El stock y el cobro usan el valor activo. */
export function UbicacionSelect() {
  const u = useUbicacion();

  return (
    <div
      role="group"
      aria-label="Ubicación activa"
      className="inline-flex h-9 shrink-0 rounded-xl border border-[#D0D5DD] bg-[#EEF1F4] p-0.5"
    >
      {LUGARES.map((id) => {
        const activo = u === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={activo}
            onClick={() => {
              if (u === id) return;
              prepararFeedback();
              feedbackToque();
              guardarUbicacion(id);
            }}
            className={`h-8 rounded-[10px] px-2.5 text-[12px] font-semibold tracking-[-0.01em] ${
              activo
                ? 'bg-[#1A1A1A] text-white shadow-[0_1px_2px_rgba(16,24,40,0.18)]'
                : 'text-[#616161] hover:text-[#1A1A1A]'
            }`}
          >
            {id}
          </button>
        );
      })}
    </div>
  );
}
