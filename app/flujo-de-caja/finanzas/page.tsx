'use client';

import { FinanzasMenu } from '@/components/finanzas/finanzas-menu';
import { FinanzasPantalla } from '@/components/finanzas/finanzas-pantalla';

export default function FinanzasHubPage() {
  return (
    <FinanzasPantalla titulo="Finanzas" volverHref="/">
      <FinanzasMenu />
    </FinanzasPantalla>
  );
}
