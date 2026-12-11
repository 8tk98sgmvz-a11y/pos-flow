'use client';

import { fechaCorta } from '@/lib/cuentas/tag';
import type { Abono } from '@/lib/cuentas/saldo';

export function CuentasHistorial({ abonos }: { abonos: Abono[] }) {
  if (abonos.length === 0) {
    return <p className="text-[13px] text-muted">Sin abonos aún.</p>;
  }
  return (
    <div className="max-h-40 space-y-2 overflow-y-auto">
      {abonos.map((a) => (
        <div key={a.id} className="flex justify-between text-[13px]">
          <span className="text-muted">
            {fechaCorta(a.fecha)} · {a.bolsillo}
          </span>
          <span className="font-mono">S/ {a.monto.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}
