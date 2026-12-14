import { ADMIN_FINANZAS_LINKS } from '@/lib/shell/admin-nav';

const TEXTOS: Record<(typeof ADMIN_FINANZAS_LINKS)[number]['id'], string> = {
  resumen: 'P&L: ventas cobradas, costo, utilidad bruta y neta.',
  flujo: 'Efectivo, Yape, Plin y Banco del día.',
  arqueo: 'Cierres anteriores: esperado vs contado.',
  margen: 'Margen por sol vendido y por producto.',
  resultados: 'Lo vendido, el costo, los gastos y lo que queda.',
  productos: 'Unidades, venta, costo y margen de cada producto.',
};

/** Hub Finanzas ← admin-nav (fuente única). */
export const seccionesFinanzas = ADMIN_FINANZAS_LINKS.map((l) => ({
  href: l.href,
  titulo: l.label,
  texto: TEXTOS[l.id],
}));
