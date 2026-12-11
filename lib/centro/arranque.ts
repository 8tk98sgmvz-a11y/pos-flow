import { leerNegocio } from '@/lib/negocio';
import { cargarProductos } from '@/lib/pos/productos';
import { diaNegocio } from '@/lib/money';

export type PasoArranque = {
  id: 'cuentas' | 'producto' | 'venta';
  n: number;
  label: string;
  href: string;
  listo: boolean;
};

export async function leerArranque(): Promise<PasoArranque[]> {
  const [negocio, productos, ventas] = await Promise.all([
    leerNegocio(),
    cargarProductos(),
    fetch('/api/ventas', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []),
  ]);

  const lista = Array.isArray(ventas) ? ventas : [];
  const hayProducto = productos.length > 0;
  let hayLote = false;
  try {
    const { listarUnidades } = await import('@/lib/imei');
    const u = await listarUnidades();
    hayLote = u.some((x) => x.estado === 'EN_TIENDA');
  } catch {
    /* ignore */
  }
  const hayVenta = lista.some((v: { canal?: string }) => String(v.canal || '').toUpperCase() !== 'FIADO');
  const cuentasOk = Boolean(String(negocio.yape || '').trim()) || hayVenta;

  return [
    {
      id: 'cuentas',
      n: 1,
      label: 'Configurar cuentas de cobro',
      href: '/ajustes',
      listo: cuentasOk,
    },
    {
      id: 'producto',
      n: 2,
      label: 'Registrar primer producto o lote',
      href: hayProducto ? '/serie' : '/pos',
      listo: hayProducto || hayLote,
    },
    {
      id: 'venta',
      n: 3,
      label: 'Realizar primera venta',
      href: '/pos',
      listo: hayVenta,
    },
  ];
}

export function progresoArranque(pasos: PasoArranque[]) {
  const hechos = pasos.filter((p) => p.listo).length;
  return { hechos, total: pasos.length, pct: Math.round((hechos / Math.max(pasos.length, 1)) * 100) };
}

export function ventaEsDeHoy(createdAt?: string) {
  return diaNegocio(createdAt) === diaNegocio();
}
