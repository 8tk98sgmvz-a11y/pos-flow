import { listarPedidos, type Pedido } from '@/lib/pedidos';
import { diaNegocio } from '@/lib/money';

export type OrdenTab = 'todos' | 'pagados' | 'fiados' | 'devoluciones';

export type OrdenHub = {
  id: string;
  createdAt: string;
  titulo: string;
  meta: string;
  monto: number;
  estado: string;
  kind: 'pedido' | 'venta';
  tab: OrdenTab;
};

type VentaRow = {
  id: string;
  createdAt: string;
  montoTotal: number;
  canal: string;
  descripcion: string;
  estado?: string;
  cliente?: string;
};

async function listarVentas(): Promise<VentaRow[]> {
  try {
    const res = await fetch('/api/ventas', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function mapPedido(p: Pedido): OrdenHub {
  const pend = p.estado === 'PENDIENTE';
  return {
    id: p.id,
    createdAt: p.createdAt,
    titulo: p.producto,
    meta: [p.contacto, p.sku].filter(Boolean).join(' · '),
    monto: Number(p.precio || 0),
    estado: p.estado,
    kind: 'pedido',
    tab: pend ? 'fiados' : 'pagados',
  };
}

function mapVenta(v: VentaRow): OrdenHub {
  const canal = String(v.canal || '').toUpperCase();
  const estado = String(v.estado || '').toUpperCase();
  const anulada = estado === 'ANULADA';
  const fiado = canal === 'FIADO';
  return {
    id: v.id,
    createdAt: v.createdAt,
    titulo: v.descripcion || 'Venta',
    meta: [v.cliente, canal, diaNegocio(v.createdAt)].filter(Boolean).join(' · '),
    monto: Number(v.montoTotal || 0),
    estado: anulada ? 'ANULADA' : fiado ? 'FIADO' : 'PAGADO',
    kind: 'venta',
    tab: anulada ? 'devoluciones' : fiado ? 'fiados' : 'pagados',
  };
}

export async function listarOrdenesHub(): Promise<OrdenHub[]> {
  const [pedidos, ventas] = await Promise.all([listarPedidos(), listarVentas()]);
  const cobradas = ventas.filter((v) => String(v.estado || '').toUpperCase() !== 'ESPERA_PAGO');
  const rows = [...pedidos.map(mapPedido), ...cobradas.map(mapVenta)];
  return rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function filtrarOrdenes(rows: OrdenHub[], tab: OrdenTab): OrdenHub[] {
  if (tab === 'todos') return rows;
  return rows.filter((r) => r.tab === tab);
}
