'use client';

import { useCuentaPerfil } from '@/lib/shell/use-cuenta-perfil';

export function SettingsProfile() {
  const perfil = useCuentaPerfil();

  return (
    <div className="glass-card mb-3 flex items-center gap-3 px-4 py-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#008060] text-base font-semibold text-white">
        {(perfil.nombre || 'N').slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[17px] font-medium text-foreground">{perfil.nombre}</span>
        <span className="block truncate text-[13px] text-muted">{perfil.correo || 'Cuenta activa'}</span>
      </span>
    </div>
  );
}
