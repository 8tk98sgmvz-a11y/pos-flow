'use client';

import { Button, Input } from '@/components/ui';

export function PosVentaRapida({
  monto,
  nota,
  onMonto,
  onNota,
  onAgregar,
  onCerrar,
}: {
  monto: string;
  nota: string;
  onMonto: (v: string) => void;
  onNota: (v: string) => void;
  onAgregar: () => void;
  onCerrar: () => void;
}) {
  const ok = Number(monto) > 0;

  return (
    <div className="mb-3 space-y-3 rounded-2xl border border-[#E3E3E3] bg-[#F6F6F7] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#1A1A1A]">Venta rápida</p>
        <button type="button" onClick={onCerrar} className="text-[13px] font-medium text-[#616161]">
          Cerrar
        </button>
      </div>
      <Input
        label="Monto S/"
        inputMode="decimal"
        value={monto}
        onChange={(e) => onMonto(e.target.value)}
        placeholder="0.00"
        autoFocus
      />
      <Input label="Nota" value={nota} onChange={(e) => onNota(e.target.value)} placeholder="Opcional" />
      <Button variant="primary" className="h-10 w-full font-semibold" disabled={!ok} onClick={onAgregar}>
        Agregar al cobro
      </Button>
    </div>
  );
}
