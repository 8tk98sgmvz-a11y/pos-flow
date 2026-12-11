'use client';

import { Button } from '@/components/ui';
import type { TonoVence } from '@/lib/cuentas/vence';

const TONO: Record<TonoVence, string> = {
  warn: 'text-amber-400',
  danger: 'text-red-400',
  muted: 'text-muted',
};

export function CuentasTarjeta({
  nombre,
  estado,
  tono,
  monto,
  abonado,
  accion,
  onAbrir,
  onAccion,
}: {
  nombre: string;
  estado: string;
  tono: TonoVence;
  monto: string;
  abonado?: string;
  accion: string;
  onAbrir: () => void;
  onAccion: () => void;
}) {
  return (
    <div className="glass-card px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={onAbrir} className="min-w-0 flex-1 text-left">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-[14px] font-medium text-foreground">{nombre}</p>
            <p className="shrink-0 font-mono text-[13px] text-foreground">{monto}</p>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p className={`truncate text-[11px] ${TONO[tono]}`}>{estado}</p>
            {abonado ? <p className="shrink-0 text-[11px] text-muted">{abonado}</p> : null}
          </div>
        </button>
        <Button
          variant="primary"
          onClick={(e) => {
            e.stopPropagation();
            onAccion();
          }}
          className="h-7 shrink-0 px-2.5 text-[11px]"
        >
          {accion}
        </Button>
      </div>
    </div>
  );
}
