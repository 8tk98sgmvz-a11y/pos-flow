'use client';

import { useRouter } from 'next/navigation';

export function SettingsHeader({
  titulo = 'Ajustes',
  onBack,
}: {
  titulo?: string;
  onBack?: () => void;
}) {
  const router = useRouter();
  const salir = () => {
    if (window.history.length > 1) router.back();
    else router.push('/');
  };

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
        onClick={salir}
        className="glass-button flex h-9 w-9 items-center justify-center px-0 text-[18px] leading-none"
      >
        ×
      </button>
    </div>
  );
}
