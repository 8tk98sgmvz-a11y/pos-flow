'use client';

import { CxcShell } from '@/components/dashboard/cxc-shell';
import { useFiados } from '@/lib/fiados/use-fiados';
import { FiadosResumen } from './fiados-resumen';
import { FiadosTabla } from './fiados-tabla';

export function FiadosVista() {
  const { q, setQ, total, abiertas, filtradas, cobrar, abrirWhatsApp } = useFiados();

  return (
    <CxcShell>
      <FiadosResumen total={total} cantidad={abiertas.length} q={q} onQ={setQ} />
      <FiadosTabla filas={filtradas} onCobrar={cobrar} onWhatsApp={abrirWhatsApp} />
    </CxcShell>
  );
}
