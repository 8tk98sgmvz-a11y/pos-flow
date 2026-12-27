'use client';

import { useParams } from 'next/navigation';
import { FlujoCuentaPantalla } from '@/components/flujo/FlujoCuentaPantalla';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { cuentaDesdeSlug, FLUJO_RUTAS } from '@/lib/flujo/rutas';

export default function FlujoCuentaPage() {
  const params = useParams<{ cuenta: string }>();
  const cuenta = cuentaDesdeSlug(String(params.cuenta || ''));
  if (!cuenta) {
    return (
      <FlujoShell title="Cuenta">
        <FastBackLink href={FLUJO_RUTAS.hub}>← Flujo de Caja</FastBackLink>
        <p className="mt-4 text-[14px] text-[#616161]">Esa cuenta no existe.</p>
      </FlujoShell>
    );
  }
  return <FlujoCuentaPantalla cuenta={cuenta} />;
}
