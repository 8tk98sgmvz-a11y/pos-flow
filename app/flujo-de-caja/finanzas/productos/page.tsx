'use client';

import { useEffect, useState } from 'react';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { listarProductosFinanza, type ProductoFinanza } from '@/lib/finanzas/productos';

function soles(n: number) {
  const texto = Number(n || 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `S/ ${texto}`;
}

function unidades(n: number) {
  return Number(n || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 });
}

const encabezado =
  'sticky top-16 z-20 bg-[rgb(9_9_11/0.78)] backdrop-blur-md border-b border-white/10 px-5 py-3.5 text-caption font-medium text-subtle whitespace-nowrap';

export default function DetalleProductosPage() {
  const [productos, setProductos] = useState<ProductoFinanza[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    void listarProductosFinanza()
      .then(setProductos)
      .catch(() => setProductos([]))
      .finally(() => setListo(true));
  }, []);

  return (
    <FlujoShell>
      <div className="pb-24">
        <FastBackLink href="/flujo-de-caja/finanzas" className="text-caption text-primary">
          ← Finanzas
        </FastBackLink>
        <div className="mt-ds-4 rounded-2xl bg-surface ring-1 ring-white/[0.08]">
          <table className="w-full border-separate border-spacing-0 text-footnote text-foreground">
            <thead>
              <tr>
                <th className={`${encabezado} text-left rounded-tl-2xl`}>Producto</th>
                <th className={`${encabezado} text-center`}>Unidades</th>
                <th className={`${encabezado} text-right`}>Venta</th>
                <th className={`${encabezado} text-right`}>Costo</th>
                <th className={`${encabezado} text-right rounded-tr-2xl`}>Margen</th>
              </tr>
            </thead>
            <tbody>
              {!listo && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-subtle">
                    Cargando…
                  </td>
                </tr>
              )}
              {listo && productos.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-subtle">
                    Todavía no hay ventas por producto.
                  </td>
                </tr>
              )}
              {productos.map((producto, i) => {
                const positivo = producto.margen >= 0;
                const linea = i === productos.length - 1 ? '' : 'border-b border-white/[0.06]';
                return (
                  <tr key={producto.producto}>
                    <td className={`px-5 py-4 font-medium text-foreground ${linea}`}>{producto.producto}</td>
                    <td className={`px-5 py-4 text-center text-subtle tabular-nums ${linea}`}>{unidades(producto.unidades)}</td>
                    <td className={`px-5 py-4 text-right tabular-nums whitespace-nowrap ${linea}`}>{soles(producto.total)}</td>
                    <td className={`px-5 py-4 text-right tabular-nums whitespace-nowrap ${linea}`}>{soles(producto.costo)}</td>
                    <td className={`px-5 py-4 text-right ${linea}`}>
                      <span
                        className={`inline-flex whitespace-nowrap tabular-nums rounded-full px-2.5 py-1 text-caption font-medium ${
                          positivo ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                        }`}
                      >
                        {soles(producto.margen)} · {producto.margenPct.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </FlujoShell>
  );
}
