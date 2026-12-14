'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBusquedaGlobal } from '@/hooks/useBusquedaGlobal';
import { closeSearch, onSearchClose, onSearchOpen } from '@/lib/shell/search-bus';
import { DRAWER_MAIN } from '@/lib/shell/drawer-menu';
import type { BusquedaHit } from '@/lib/services/busqueda';

/** Mismos href del cajón, query incluido (`?tab=`, `?seccion=`). */
function menuHits(): BusquedaHit[] {
  const out: BusquedaHit[] = [];
  const seen = new Set<string>();
  const push = (label: string, href: string, grupo: string) => {
    const key = `${label}|${href}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ tipo: 'menu', label, href, grupo });
  };
  for (const n of DRAWER_MAIN) {
    if (n.href) push(n.label, n.href, 'Menú');
    for (const c of n.children || []) {
      if (c.href) push(c.label, c.href, n.label);
    }
  }
  return out;
}

const TIPO_LABEL: Record<string, string> = {
  producto: 'Producto',
  imei: 'IMEI/Serie',
  fiado: 'Fiado',
  pedido: 'Pedido',
  menu: 'Menú',
};

export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const { hits: dataHits, loading } = useBusquedaGlobal(open ? q : '');

  const menu = useMemo(() => {
    const all = menuHits();
    const s = q.trim().toLowerCase();
    if (!s) return all.slice(0, 6);
    return all.filter((h) => h.label.toLowerCase().includes(s)).slice(0, 6);
  }, [q]);

  const hits = useMemo(() => {
    if (!q.trim()) return menu;
    return [...dataHits, ...menu].slice(0, 16);
  }, [q, dataHits, menu]);

  useEffect(() => {
    const stopOpen = onSearchOpen(() => {
      setOpen(true);
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 30);
    });
    const stopClose = onSearchClose(() => setOpen(false));
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        setQ('');
        setTimeout(() => inputRef.current?.focus(), 30);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      stopOpen();
      stopClose();
      window.removeEventListener('keydown', onKey);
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
      <button
        type="button"
        aria-label="Cerrar búsqueda"
        className="absolute inset-0 bg-black/35"
        onClick={() => closeSearch()}
      />
      <div className="absolute inset-x-3 top-[12%] mx-auto max-w-lg overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white shadow-lg sm:inset-x-auto">
        <div className="flex items-center gap-2 border-b border-[#E3E3E3] px-3 py-2.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#616161]" aria-hidden>
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Productos, IMEI, fiados, pedidos…"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#1A1A1A] outline-none placeholder:text-[#616161]"
          />
          <button type="button" onClick={() => closeSearch()} className="text-[12px] font-medium text-[#616161]">
            Esc
          </button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-1">
          {loading && q.trim() ? (
            <li className="px-4 py-3 text-[13px] text-[#616161]">Buscando…</li>
          ) : null}
          {hits.map((h, i) => (
            <li key={`${h.tipo}-${h.href}-${h.label}-${i}`}>
              <button
                type="button"
                onClick={() => ir(h.href)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F1F2F4]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-[#1A1A1A]">{h.label}</span>
                  {h.meta ? (
                    <span className="block text-[11px] tabular-nums text-[#616161]">{h.meta}</span>
                  ) : null}
                </span>
                <span className="shrink-0 text-[11px] text-[#616161]">
                  {TIPO_LABEL[h.tipo] || h.grupo || ''}
                </span>
              </button>
            </li>
          ))}
          {!hits.length && !loading ? (
            <li className="px-4 py-6 text-center text-[13px] text-[#616161]">Sin resultados</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
