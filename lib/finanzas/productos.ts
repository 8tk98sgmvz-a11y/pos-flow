import { computeRealMargin } from '@/lib/finance/margin';
import { pct } from '@/lib/money';

export type ProductoFinanza = {
  producto: string;
  unidades: number;
  total: number;
  costo: number;
  margen: number;
  margenPct: number;
  costoPendiente: boolean;
};

export async function listarProductosFinanza(): Promise<ProductoFinanza[]> {
  const res = await fetch('/api/reportes/productos', { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((row) => {
    const total = Number(row.total || 0);
    const costo = Number(row.costo || 0);
    const real = computeRealMargin({
      ingresoCobrado: total,
      costoReal: costo > 0 ? costo : null,
    });
    const margen = real.costoPendiente ? 0 : Number(real.margenNeto);
    return {
      producto: String(row.producto || 'Producto'),
      unidades: Number(row.unidades || 0),
      total,
      costo,
      margen,
      margenPct: real.costoPendiente ? 0 : pct(margen, total),
      costoPendiente: real.costoPendiente,
    };
  });
}
