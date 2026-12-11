'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { closeSearch, onSearchClose, onSearchOpen } from '@/lib/shell/search-bus';
import { DRAWER_MAIN } from '@/lib/shell/drawer-menu';

type Hit = { label: string; href: string; grupo: string };

function flattenHits(): Hit[] {
  const out: Hit[] = [];
  for (const n of DRAWER_MAIN) {
    if (n.href) out.push({ label: n.label, href: n.href.split('?')[0], grupo: 'Menú' });
    for (const c of n.children || []) {
      if (c.href) out.push({ label: c.label, href: c.href.split('?')[0], grupo: n.label });
    }
  }
  out.push(
    { label: 'POS / Cobrar', href: '/pos', grupo: 'Operación' },
    { label: 'Nuevo pedido', href: '/pedidos/nuevo', grupo: 'Operación' },
    { label: 'Etiquetas', href: '/etiquetas', grupo: 'Contenido' },
    { label: 'Ajustes', href: '/ajustes', grupo: 'Sistema' }
  );
  return out;
}

export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const all = flattenHits();
    const s = q.trim().toLowerCase();
    if (!s) return all.slice(0, 8);
    return all.filter((h) => h.label.toLowerCase().includes(s)).slice(0, 12);
  }, [q]);

  useEffect(() => {
    const stopOpen = onSearchOpen(() => {
      setOpen(true);
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 30);
    });
    const stopClose = onSearchClose(() => setOpen(false));
    return () => {
      stopOpen();
      stopClose();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSearch();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  const ir = (href: string) => {
    closeSearch();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <button type="button" aria-label="Cerrar búsqueda" className="absolute inset-0 bg-black/35" onClick={() => closeSearch()} />
      <div className="absolute inset-x-3 top-[12%] mx-auto max-w-lg overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white shadow-lg sm:inset-x-auto">
        <div className="flex items-center gap-2 border-b border-[#E3E3E3] px-3 py-2.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#616161]" aria-hidden>
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar en POS Flow"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#1A1A1A] outline-none placeholder:text-[#616161]"
          />
          <button type="button" onClick={() => closeSearch()} className="text-[12px] font-medium text-[#616161]">
            Esc
          </button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-1">
          {hits.map((h) => (
            <li key={`${h.grupo}-${h.href}-${h.label}`}>
              <button
                type="button"
                onClick={() => ir(h.href)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F1F2F4]"
              >
                <span className="text-[13px] font-medium text-[#1A1A1A]">{h.label}</span>
                <span className="text-[11px] text-[#616161]">{h.grupo}</span>
              </button>
            </li>
          ))}
          {!hits.length ? (
            <li className="px-4 py-6 text-center text-[13px] text-[#616161]">Sin resultados</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
