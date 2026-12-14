'use client';

import { useState } from 'react';
import { validarClaveSupervisor } from '@/lib/supervisor';

export function ClaveSupervisor({ onCerrar, onLista }: { onCerrar: () => void; onLista: () => void }) {
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');

  async function aceptar() {
    const ok = await validarClaveSupervisor(clave);
    if (!ok) {
      setError('Clave incorrecta');
      return;
    }
    onLista();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="w-full max-w-sm rounded-3xl bg-white p-4">
        <p className="text-[16px] font-semibold">Clave de supervisor</p>
        <p className="mt-1 text-[13px] text-[#616161]">Anular, cambiar precios o cerrar caja pide esta clave.</p>
        <input
          autoFocus
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void aceptar()}
          className="mt-3 h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[16px]"
        />
        {error ? <p className="mt-2 text-[13px] text-[#8A6A00]">{error}</p> : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" className="h-12 rounded-xl bg-[#F1F2F4] text-[14px] font-medium" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="button" className="h-12 rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white" onClick={() => void aceptar()}>
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
