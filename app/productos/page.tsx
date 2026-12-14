'use client';

import Link from 'next/link';
import { AppShell } from '@/components/dashboard/dashboard-shell';
import { ADMIN_PRODUCTOS_LINKS } from '@/lib/shell/admin-nav';

export default function ProductosHubPage() {
  return (
    <AppShell title="Productos">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <p className="text-[13px] text-[#616161]">
          Catálogo, inventario por ubicación, series/IMEI, transferencias y tarjetas de regalo.
        </p>
        <section className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
          {ADMIN_PRODUCTOS_LINKS.map((l, i) => (
            <Link
              key={l.id}
              href={l.href}
              prefetch
              className={`flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F1F2F4] ${
                i === 0 ? '' : 'border-t border-[#E3E3E3]'
              }`}
            >
              <span className="text-[14px] font-medium text-[#1A1A1A]">{l.label}</span>
              <span className="text-[#616161]">›</span>
            </Link>
          ))}
        </section>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/serie"
            className="inline-flex h-10 items-center rounded-xl bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white"
          >
            Ir a inventario
          </Link>
          <Link
            href="/escanear-inventario"
            className="inline-flex h-10 items-center rounded-xl bg-[#F1F2F4] px-4 text-[13px] font-medium"
          >
            Escanear
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
