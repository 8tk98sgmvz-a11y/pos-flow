'use client';

import { useEffect, useState } from 'react';
import { leerEstadoRed, onEstadoRed, type EstadoRed as Estado } from '@/lib/red';
import { pendientesCola } from '@/lib/cola-red';

export function EstadoRed() {
  const [estado, setEstado] = useState<Estado>({ enLinea: true, lenta: false, pendientes: 0 });

  useEffect(() => {
    const sync = () => setEstado({ ...leerEstadoRed(), pendientes: pendientesCola() });
    sync();
    return onEstadoRed(sync);
  }, []);

  if (estado.enLinea && !estado.lenta && !estado.pendientes) return null;

  const texto = !estado.enLinea
    ? 'Sin internet · el equipo sigue trabajando'
    : estado.pendientes
      ? `${estado.pendientes} por enviar`
      : 'Internet lento';

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center px-3 pt-[max(0.4rem,env(safe-area-inset-top))]"
    >
      <p className="rounded-full border border-[#E3E3E3] bg-white px-3 py-1 text-[11px] font-medium text-[#1A1A1A] shadow-sm">
        {texto}
      </p>
    </div>
  );
}
