import { ADMIN_FINANZAS_LINKS } from '@/lib/shell/admin-nav';

/** Hub Finanzas ← admin-nav (fuente única). */
export const seccionesFinanzas = ADMIN_FINANZAS_LINKS.map((l) => ({
  id: l.id,
  href: l.href,
  titulo: l.label,
}));
