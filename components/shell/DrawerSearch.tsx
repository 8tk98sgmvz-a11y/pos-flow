'use client';

import { useRef } from 'react';

export function DrawerSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-3">
      <label className="flex h-9 min-w-0 flex-1 cursor-text items-center gap-2 rounded-full border border-white/12 bg-[#1a1a1a] pl-3 pr-3">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0 text-white/50" aria-hidden>
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Buscar"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/40"
        />
      </label>
    </div>
  );
}
