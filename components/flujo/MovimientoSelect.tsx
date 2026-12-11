'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { sonarAbrirSelector, sonarTick } from '@/lib/sonido';

export function MovimientoSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const actual = options.find((o) => o.id === value)?.label || label;

  useEffect(() => {
    if (!abierto) return;
    sonarAbrirSelector();
    const fuera = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  return (
    <div ref={root} className="relative z-20 block">
      <span className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-muted">{label}</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={listId}
        aria-label={label}
        onClick={() => setAbierto((v) => !v)}
        className={`flujo-campo flex h-12 w-full items-center px-3 text-left outline-none ${
          abierto ? 'flujo-campo-abierto' : ''
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">{actual}</span>
        <span aria-hidden className="text-[18px] leading-none text-muted">
          {abierto ? '⌃' : '⌄'}
        </span>
      </button>

      {abierto ? (
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          className="flujo-menu absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-56 overflow-hidden"
        >
          <div className="border-b border-white/10 px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
          </div>
          <div className="max-h-48 overflow-y-auto overscroll-contain p-1">
            {options.map((o) => {
              const activo = o.id === value;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="option"
                  aria-selected={activo}
                  onClick={() => {
                    sonarTick();
                    onChange(o.id);
                    setAbierto(false);
                  }}
                  className={`flex w-full items-center rounded-[10px] px-3 py-2.5 text-left text-[15px] transition ${
                    activo
                      ? 'bg-[#008060] font-medium text-white'
                      : 'text-foreground hover:bg-white/[0.08] active:bg-white/[0.12]'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {activo ? <span className="text-[13px]">✓</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
