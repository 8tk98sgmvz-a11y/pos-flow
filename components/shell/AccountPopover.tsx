'use client';

import Link from 'next/link';
import { cerrarSesionLocal } from '@/lib/centro/sesion';

/** Solo cuenta: agregar o salir. La tuerca abre Ajustes. */
export function AccountPopover({ onDone }: { onDone: () => void }) {
  const salir = () => {
    onDone();
    void cerrarSesionLocal().then(() => {
      window.location.href = '/login';
    });
  };

  return (
    <div className="absolute bottom-full left-2 right-2 mb-2 overflow-hidden rounded-xl border border-white/12 bg-[rgb(12_12_14)] shadow-lg">
      <Link href="/login" onClick={onDone} className="block px-4 py-3 text-[15px] hover:bg-white/5">
        Agregar cuenta
      </Link>
      <button
        type="button"
        onClick={salir}
        className="block w-full border-t border-white/10 px-4 py-3 text-left text-[15px] text-danger hover:bg-white/5"
      >
        Cerrar sesión
      </button>
    </div>
  );
}
