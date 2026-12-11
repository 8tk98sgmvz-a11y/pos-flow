'use client';

import { Button } from '@/components/ui';
import type { VentaHoy } from '@/lib/pos/tipos';

export type { VentaHoy };

function hora(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function PosVentasHoy({
  ventas,
  onAnular,
  onDetalle,
}: {
  ventas: VentaHoy[];
  onAnular: (id: string) => void;
  onDetalle: (v: VentaHoy) => void;
}) {
  if (!ventas.length) {
    return (
      <div className="mt-4 rounded-2xl border border-[#E3E3E3] bg-[#F6F6F7] px-3 py-3">
        <p className="text-[12px] text-[#616161]">Sin ventas hoy</p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#616161]">Ventas de hoy</p>
      <div className="max-h-48 space-y-1.5 overflow-y-auto overscroll-contain">
        {ventas.map((v) => {
          const anulada = String(v.estado || '').toUpperCase() === 'ANULADA';
          return (
            <div
              key={v.id}
              className={`flex items-center gap-2 rounded-xl border border-[#E3E3E3] bg-white px-3 py-2.5 ${
                anulada ? 'opacity-50' : ''
              }`}
            >
              <button type="button" onClick={() => onDetalle(v)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-[13px] font-medium text-[#1A1A1A]">{v.descripcion || 'Venta'}</p>
                <p className="text-[11px] text-[#616161]">
                  {hora(v.createdAt)} · {v.canal}
                  {anulada ? ' · Anulada' : ''}
                </p>
              </button>
              <span className="shrink-0 text-[13px] font-semibold tabular-nums tracking-[-0.01em] text-[#1A1A1A]">
                <span className="mr-0.5 text-[11px] font-medium text-[#616161]">S/</span>
                {Number(v.montoTotal || 0).toFixed(2)}
              </span>
              {!anulada ? (
                <Button variant="ghost" className="h-8 shrink-0 px-2 text-[11px]" onClick={() => onAnular(v.id)}>
                  Anular
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
