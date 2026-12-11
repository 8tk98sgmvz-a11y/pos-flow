'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { leerArranque, progresoArranque, type PasoArranque } from '@/lib/centro/arranque';

export function InicioArranque() {
  const [pasos, setPasos] = useState<PasoArranque[]>([]);

  useEffect(() => {
    let vivo = true;
    const load = async () => {
      const next = await leerArranque();
      if (vivo) setPasos(next);
    };
    void load();
    const stop = onLive(() => void load());
    return () => {
      vivo = false;
      stop();
    };
  }, []);

  if (!pasos.length) return null;
  const { hechos, total, pct } = progresoArranque(pasos);
  if (hechos >= total) return null;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-[#1A1A1A]">
            Prepárate para vender
          </p>
          <p className="mt-0.5 text-[12px] tabular-nums text-[#616161]">
            {hechos} de {total} listos
          </p>
        </div>
        <span className="text-[12px] font-semibold tabular-nums text-[#008060]">{pct}%</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#F1F2F4]">
        <div className="h-full rounded-full bg-[#008060] transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-2 space-y-0.5">
        {pasos.map((p) => (
          <li key={p.id}>
            <Link
              href={p.href}
              prefetch
              className={`flex items-center gap-3 rounded-xl px-1.5 py-2.5 text-left hover:bg-[#F1F2F4] ${
                p.listo ? 'opacity-55' : ''
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                  p.listo ? 'bg-[#008060]/15 text-[#008060]' : 'bg-[#F1F2F4] text-[#1A1A1A]'
                }`}
              >
                {p.listo ? '✓' : p.n}
              </span>
              <span
                className={`min-w-0 flex-1 text-[13px] ${
                  p.listo ? 'text-[#616161] line-through' : 'font-medium text-[#1A1A1A]'
                }`}
              >
                {p.label}
              </span>
              {!p.listo ? <span className="text-[#616161]">›</span> : null}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
