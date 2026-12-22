import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Hit = {
  tipo: 'producto' | 'imei' | 'fiado' | 'pedido';
  label: string;
  href: string;
  meta?: string;
};

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const q = String(new URL(request.url).searchParams.get('q') || '').trim();
    if (q.length < 1) return NextResponse.json([]);

    const like = `%${q.toLowerCase()}%`;
    const hits: Hit[] = [];

    const productos = await all<{ nombre: string; sku: string; precio: number; stock: number }>(
      `SELECT nombre, sku, precio, stock FROM productos
       WHERE "cuentaId" = ?
         AND (lower(nombre) LIKE ? OR lower(sku) LIKE ?)
       ORDER BY nombre ASC LIMIT 8`,
      [cuentaId, like, like]
    );
    for (const p of productos) {
      hits.push({
        tipo: 'producto',
        label: String(p.nombre || p.sku),
        href: `/pos?q=${encodeURIComponent(String(p.sku || p.nombre))}`,
        meta: `S/ ${Number(p.precio || 0).toFixed(2)} · stock ${Number(p.stock || 0)}`,
      });
    }

    const unidades = await all<{ codigo: string; sku: string; estado: string }>(
      `SELECT codigo, sku, estado FROM unidades
       WHERE "cuentaId" = ?
         AND (lower(codigo) LIKE ? OR lower(sku) LIKE ?)
       ORDER BY "createdAt" DESC LIMIT 8`,
      [cuentaId, like, like]
    );
    for (const u of unidades) {
      hits.push({
        tipo: 'imei',
        label: String(u.codigo),
        href: `/serie?q=${encodeURIComponent(String(u.codigo))}`,
        meta: `${u.sku} · ${u.estado}`,
      });
    }

    const fiados = await all<{ id: string; cliente: string; monto: number; estado: string }>(
      `SELECT id, cliente, monto, estado FROM cuentas_por_cobrar
       WHERE "cuentaId" = ?
         AND (lower(cliente) LIKE ? OR lower(descripcion) LIKE ? OR lower(id) LIKE ?)
       ORDER BY "createdAt" DESC LIMIT 6`,
      [cuentaId, like, like, like]
    );
    for (const f of fiados) {
      hits.push({
        tipo: 'fiado',
        label: String(f.cliente),
        href: `/cuentas?tab=cobrar&id=${encodeURIComponent(String(f.id))}`,
        meta: `S/ ${Number(f.monto || 0).toFixed(2)} · ${f.estado}`,
      });
    }

    const pedidos = await all<{ id: string; producto: string; precio: number; estado: string }>(
      `SELECT id, producto, precio, estado FROM pedidos
       WHERE "cuentaId" = ?
         AND (lower(producto) LIKE ? OR lower(sku) LIKE ? OR lower(contacto) LIKE ?)
       ORDER BY "createdAt" DESC LIMIT 6`,
      [cuentaId, like, like, like]
    );
    for (const p of pedidos) {
      hits.push({
        tipo: 'pedido',
        label: String(p.producto),
        href: `/pedidos`,
        meta: `S/ ${Number(p.precio || 0).toFixed(2)} · ${p.estado}`,
      });
    }

    return NextResponse.json(hits.slice(0, 20));
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/buscar') }, { status: 500 });
  }
}
