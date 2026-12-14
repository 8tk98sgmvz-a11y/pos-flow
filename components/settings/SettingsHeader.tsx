'use client';

import { irAtras } from '@/lib/shell/fast-nav';

export function SettingsHeader({
  titulo = 'Ajustes',
  onBack,
}: {
  titulo?: string;
  onBack?: () => void;
}) {
  return (
    <div className="mb-3 flex shrink-0 items-center gap-2.5">
      {onBack ? (
        <button
          type="button"
          aria-label="Volver"
          onClick={onBack}
          className="glass-button flex h-9 w-9 items-center justify-center px-0 text-[18px] leading-none"
        >
          ‹
        </button>
      ) : (
        <div className="w-9" />
      )}
      <h1 className="min-w-0 flex-1 truncate text-title-2 font-semibold tracking-tight text-foreground">
        {titulo}
      </h1>
      <button
        type="button"
        aria-label="Cerrar"
        onClick={() => irAtras('/')}
        className="glass-button flex h-9 w-9 items-center justify-center px-0 text-[18px] leading-none"
      >
        ×
      </button>
    </div>
  );
}
