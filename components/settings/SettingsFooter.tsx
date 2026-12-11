'use client';

import { useState } from 'react';

export function SettingsFooter({ onBuscar }: { onBuscar: (q: string) => void }) {
  const [q, setQ] = useState('');

  return (
    <div className="shrink-0 border-t border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] bg-surface px-3 py-3">
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          onBuscar(e.target.value);
        }}
        placeholder="Buscar en ajustes"
        className="glass-field h-10 w-full rounded-lg px-3 text-body outline-none"
      />
    </div>
  );
}
