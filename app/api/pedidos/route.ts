import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, get, run } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all('SELECT * FROM pedidos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [
      cuentaId,
    ]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/pedidos') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = body.id || `ped-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();
    const producto = String(body.producto || '').trim() || 'Pedido';
    const sku = String(body.sku || '').trim();
    const precio = Number(body.precio || 0);
    const estado = String(body.estado || 'PENDIENTE');
    const contacto = String(body.contacto || '').trim();
    const descuento = Number(body.descuento || 0);
    const envio = Number(body.envio || 0);
    const impuesto = Number(body.impuesto || 0);
    const notas = String(body.notas || '').trim();
    const etiquetas = Array.isArray(body.etiquetas)
      ? body.etiquetas.map((t: unknown) => String(t).trim()).filter(Boolean).join(',')
      : String(body.etiquetas || '').trim();
    const mercado = String(body.mercado || '').trim();

    await run(
      `INSERT INTO pedidos (
        id, "createdAt", producto, sku, precio, estado, "cuentaId",
        contacto, descuento, envio, impuesto, notas, etiquetas, mercado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        createdAt,
        producto,
        sku,
        precio,
        estado,
        cuentaId,
        contacto,
        descuento,
        envio,
        impuesto,
        notas,
        etiquetas,
        mercado,
      ]
    );

    if (etiquetas) {
      for (const nombre of etiquetas
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean)) {
        const row = await get(
          'SELECT * FROM etiquetas WHERE "cuentaId" = ? AND lower(nombre) = lower(?)',
          [cuentaId, nombre]
        );
        if (row) {
          await run(`UPDATE etiquetas SET usos = usos + 1 WHERE id = ? AND "cuentaId" = ?`, [
            row.id,
            cuentaId,
          ]);
        } else {
          await run(
            `INSERT INTO etiquetas (id, "createdAt", nombre, usos, "cuentaId") VALUES (?, ?, ?, 1, ?)`,
            [
              `tag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              new Date().toISOString(),
              nombre,
              cuentaId,
            ]
          );
        }
      }
    }

    return NextResponse.json(
      await get('SELECT * FROM pedidos WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/pedidos') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });
    const estado = String(body.estado || 'ATENDIDO');
    await run(`UPDATE pedidos SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [
      estado,
      id,
      cuentaId,
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/pedidos') }, { status: 500 });
  }
}
