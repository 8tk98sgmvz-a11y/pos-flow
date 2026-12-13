'use client';

import Link from 'next/link';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Text } from '@/components/ui';
import { seccionesFinanzas } from '@/lib/finanzas/enlaces';

export default function FinanzasFlujoPage() {
  return (
    <FlujoShell>
      <FastBackLink href="/flujo-de-caja" className="text-caption text-primary">
        ← Flujo
      </FastBackLink>
      <Text as="h2" variant="headline" className="mt-ds-1 mb-ds-4">
        Finanzas
      </Text>
      <div className="grid max-w-3xl gap-2">
        {seccionesFinanzas.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#D0D5DD] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:border-[#1A1A1A]"
          >
            <span>
              <Text as="span" variant="body" className="block">
                {seccion.titulo}
              </Text>
              <Text as="span" variant="caption" className="block mt-ds-1">
                {seccion.texto}
              </Text>
            </span>
            <span className="text-subtle text-body" aria-hidden>
              ›
            </span>
          </Link>
        ))}
      </div>
    </FlujoShell>
  );
}
