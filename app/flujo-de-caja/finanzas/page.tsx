'use client';

import Link from 'next/link';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { Text } from '@/components/ui';
import { seccionesFinanzas } from '@/lib/finanzas/enlaces';

export default function FinanzasFlujoPage() {
  return (
    <FlujoShell>
      <Link href="/flujo-de-caja" className="text-caption text-primary">
        Flujo
      </Link>
      <Text as="h2" variant="headline" className="mt-ds-1 mb-ds-4">
        Finanzas
      </Text>
      <div className="glass-card max-w-lg overflow-hidden">
        {seccionesFinanzas.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            className="flex items-center justify-between gap-ds-3 px-ds-4 py-ds-4 border-b border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] last:border-0 hover:bg-white/[0.04]"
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
