'use client';

import Link from 'next/link';
import { AjustePanel } from './ajuste-panel';

const LINKS = [
  { href: '/serie', label: 'Lotes / series', ayuda: 'IMEI y unidades en tienda' },
  { href: '/pos', label: 'Punto de venta', ayuda: 'Cobrar e inventariar al vender' },
  { href: '/flujo-de-caja/finanzas/productos', label: 'Productos y margen', ayuda: 'Costo real por producto' },
  { href: '/catalogo', label: 'Catálogo', ayuda: 'Vitrina pública del negocio' },
] as const;

export function AjusteInventario() {
  return (
    <AjustePanel titulo="Inventario y POS" ayuda="Atajos a inventario y venta. No duplica la lógica de Caja.">
      <div className="divide-y divide-white/10">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-white/5"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] text-foreground">{l.label}</span>
              <span className="mt-0.5 block text-[12px] text-muted">{l.ayuda}</span>
            </span>
            <span className="text-muted">›</span>
          </Link>
        ))}
      </div>
    </AjustePanel>
  );
}
