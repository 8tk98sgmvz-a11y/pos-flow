import { mesEnCurso } from '@/lib/finanzas/equilibrio';
import { rotacionInventario } from '@/lib/finanzas/ratios';
import { money } from '@/lib/money';
import { cargarProductos } from '@/lib/pos/productos';
import { resumenPnl } from '@/lib/pnl';

export type FilaInventario = {
  id: string;
  nombre: string;
  unidades: number;
  costo: number;
  valor: number;
};

export type InventarioFinanzas = {
  valor: number;
  rotacion: number | null;
  filas: FilaInventario[];
};

export function unidadesEnStock(p: { stock?: number; stockTienda?: number; stockAlmacen?: number }) {
  return money(Number(p.stockTienda ?? p.stock ?? 0) + Number(p.stockAlmacen || 0));
}

export async function inventarioFinanzas(): Promise<InventarioFinanzas> {
  const productos = await cargarProductos();
  const filas = productos
    .map((p) => {
      const unidades = unidadesEnStock(p);
      const costo = money(Number(p.costo || 0));
      return {
        id: String(p.id),
        nombre: String(p.nombre || 'Producto'),
        unidades,
        costo,
        valor: money(unidades * costo),
      };
    })
    .sort((a, b) => b.valor - a.valor || a.nombre.localeCompare(b.nombre, 'es'));
  const valor = money(filas.reduce((acc, fila) => acc + fila.valor, 0));

  let rotacion: number | null = null;
  try {
    const pnl = await resumenPnl(mesEnCurso());
    rotacion = rotacionInventario(pnl.costo, valor);
  } catch {
    rotacion = null;
  }

  return { valor, rotacion, filas };
}
