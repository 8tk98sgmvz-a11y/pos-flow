import Link from 'next/link';
import type { ReactNode } from 'react';

export function FlujoEnlace({
  href,
  titulo,
  detalle,
  valor,
  tono,
  icono,
}: {
  href: string;
  titulo: string;
  detalle?: string;
  valor?: string;
  tono?: string;
  icono?: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch
      className="flex items-center gap-3 border-t border-[#E3E3E3] px-4 py-3.5 first:border-t-0 hover:bg-[#F7F8FA]"
    >
      {icono}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-[#1A1A1A]">{titulo}</span>
        {detalle ? <span className="mt-0.5 block truncate text-[12px] text-[#616161]">{detalle}</span> : null}
      </span>
      {valor ? (
        <span className="shrink-0 text-[14px] font-semibold tabular-nums" style={tono ? { color: tono } : undefined}>
          {valor}
        </span>
      ) : null}
      <span className="shrink-0 text-[#616161]">›</span>
    </Link>
  );
}

export function FlujoGrupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <p className="mb-2 px-1 text-[12px] font-semibold tracking-[0.04em] text-[#616161]">{titulo}</p>
      <div className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">{children}</div>
    </section>
  );
}
