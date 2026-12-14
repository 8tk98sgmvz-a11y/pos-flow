'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { fetchResumen, readResumenCache } from '@/lib/resumen-client';
import { openSearch } from '@/lib/shell/search-bus';

export function CajaStatusChip({ compact = false }: { compact?: boolean }) {
  const [saldo, setSaldo] = useState(() => readResumenCache().saldoDisponible);
  const [abierta, setAbierta] = useState(true);

  useEffect(() => {
    const pull = async () => {
      const r = await fetchResumen();
      if (!r) return;
      setSaldo(r.saldoDisponible);
      setAbierta(!(r.arqueoHoy && r.ventasHoy === 0));
    };
    void pull();
    return onLive(() => void pull());
  }, []);

  return (
    <Link
      href="/flujo-de-caja"
      prefetch
      className={`inline-flex h-9 items-center gap-2 rounded-xl border border-[#E3E3E3] bg-white px-2.5 text-[12px] font-medium text-[#1A1A1A] hover:bg-[#F1F2F4] ${
        compact ? 'max-w-[9.5rem]' : ''
      }`}
      title="Sesión de caja"
    >
      <span className={abierta ? 'text-[#008060]' : 'text-[#616161]'}>●</span>
      <span className="truncate">{abierta ? 'Caja abierta' : 'Caja'}</span>
      {!compact ? (
        <span className="tabular-nums text-[#616161]">S/ {Number(saldo || 0).toFixed(2)}</span>
      ) : null}
    </Link>
  );
}

export function SearchChip() {
  return (
    <button
      type="button"
      onClick={() => openSearch()}
      className="inline-flex h-9 min-w-0 items-center gap-2 rounded-xl border border-[#E3E3E3] bg-[#F6F6F7] px-3 text-[12px] text-[#616161] hover:bg-[#F1F2F4] md:min-w-[12rem]"
      aria-label="Buscar"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="hidden truncate md:inline">Buscar…</span>
      <kbd className="ml-auto hidden rounded border border-[#E3E3E3] bg-white px-1.5 py-0.5 text-[10px] text-[#616161] lg:inline">
        ⌘K
      </kbd>
    </button>
  );
}
