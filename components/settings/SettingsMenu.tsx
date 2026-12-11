'use client';

import { useMemo, useState } from 'react';
import { SETTINGS_GRUPOS, SETTINGS_SECTIONS, type SettingsSectionId } from './settings-sections';
import { SettingsLinkRow } from './SettingsLinkRow';

export function SettingsMenu({ onOpen }: { onOpen: (id: SettingsSectionId) => void }) {
  const [q, setQ] = useState('');

  const filtradas = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return SETTINGS_SECTIONS;
    return SETTINGS_SECTIONS.filter(
      (item) =>
        item.label.toLowerCase().includes(s) ||
        item.ayuda.toLowerCase().includes(s) ||
        item.grupo.toLowerCase().includes(s)
    );
  }, [q]);

  return (
    <div className="space-y-5">
      <div className="relative">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#616161]"
          aria-hidden
        >
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar ajustes…"
          className="h-10 w-full rounded-[12px] border border-[#E3E3E3] bg-white pl-9 pr-3 text-[13px] text-[#1A1A1A] outline-none placeholder:text-[#616161] focus:border-[#1A1A1A]"
        />
      </div>

      {SETTINGS_GRUPOS.map((grupo) => {
        const items = filtradas.filter((s) => s.grupo === grupo);
        if (!items.length) return null;
        return (
          <section key={grupo}>
            <p className="mb-2 px-1 text-[12px] font-medium text-[#616161]">{grupo}</p>
            <div className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
              {items.map((s, i) => (
                <div key={s.id} className={i === 0 ? '' : 'border-t border-[#E3E3E3]'}>
                  <SettingsLinkRow label={s.label} ayuda={s.ayuda} onClick={() => onOpen(s.id)} />
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {!filtradas.length ? (
        <p className="px-1 py-8 text-center text-[13px] text-[#616161]">Sin resultados para “{q.trim()}”.</p>
      ) : null}
    </div>
  );
}
