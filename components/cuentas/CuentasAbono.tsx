'use client';

import { GlassPillGroup } from '@/components/ui';
import type { Bolsillo } from '@/lib/cuentas/tag';

const BOLSILLOS = [
  { id: 'EFECTIVO', label: 'Efectivo' },
  { id: 'YAPE', label: 'Yape' },
  { id: 'PLIN', label: 'Plin' },
  { id: 'BANCO', label: 'Banco' },
] as const;

export function CuentasAbono({
  bolsillo,
  saldo,
  onBolsillo,
  onAbonar,
  onLiquidar,
}: {
  bolsillo: Bolsillo;
  saldo: number;
  onBolsillo: (b: Bolsillo) => void;
  onAbonar: (monto: number) => void;
  onLiquidar: () => void;
}) {
  return (
    <div className="space-y-3">
      <GlassPillGroup
        label="Bolsillo"
        value={bolsillo}
        onChange={(id) => onBolsillo(id as Bolsillo)}
        options={[...BOLSILLOS]}
      />
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            const monto = Number(window.prompt('Monto a abonar', String(saldo)) || 0);
            if (monto > 0) onAbonar(monto);
          }}
          className="glass-button h-11 text-sm"
        >
          Abonar monto
        </button>
        <button type="button" onClick={onLiquidar} className="glass-button glass-button-primary h-11 text-sm">
          Liquidar todo
        </button>
      </div>
    </div>
  );
}
