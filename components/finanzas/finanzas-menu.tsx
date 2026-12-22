import Link from 'next/link';
import { seccionesFinanzas } from '@/lib/finanzas/enlaces';

export function FinanzasMenu() {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
      {seccionesFinanzas.map((seccion, i) => (
        <Link
          key={seccion.id}
          href={seccion.href}
          prefetch
          className={`flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F1F2F4] ${
            i === 0 ? '' : 'border-t border-[#E3E3E3]'
          }`}
        >
          <span className="text-[14px] font-medium text-[#1A1A1A]">{seccion.titulo}</span>
          <span className="text-[#616161]">›</span>
        </Link>
      ))}
    </section>
  );
}
