import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, get, run, transaction } from '@/lib/db';
import { normalizarPartes } from '@/lib/money';
import { registrarAuditoria } from '@/lib/services/server/auditoria';
import { registrarPagoEnTx } from '@/lib/services/server/pagos';
import { exigirSupervisor } from '@/lib/services/server/supervisor';
import { normalizarUbicacion } from '@/lib/inventario/ubicacion';
import {
  marcarUnidadesVendidasTx,
  registrarMovimientoInventario,
} from '@/lib/services/server/inventario';
import { asentarVentaPorId, revertirAsiento } from '@/lib/services/server/ledger';

export const dynamic = 'force-dynamic';

const round = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const id = new URL(request.url).searchParams.get('id');
    if (id) {
      const venta = await get('SELECT * FROM ventas WHERE id = ? AND "cuentaId" = ?', [id, cuentaId]);
      if (!venta) return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 });
      const items = await all(
        `SELECT "productoId", nombre, sku, quantity, precio, costo FROM venta_items WHERE "ventaId" = ? AND "cuentaId" = ?`,
        [id, cuentaId]
      );
      const devueltos = await all(
        `SELECT di."productoId" AS "productoId", COALESCE(SUM(di.quantity), 0) AS qty
         FROM devolucion_items di
         JOIN devoluciones d ON d.id = di."devolucionId" AND d."cuentaId" = di."cuentaId"
         WHERE d."ventaId" = ? AND d."cuentaId" = ?
         GROUP BY di."productoId"`,
        [id, cuentaId]
      );
      return NextResponse.json({ venta, items, devueltos });
    }
    const rows = await all('SELECT * FROM ventas WHERE "cuentaId" = ? ORDER BY "createdAt" ASC', [
      cuentaId,
    ]);
    return NextResponse.json(rows);
  } catch (e) {
    console.error('GET /api/ventas error:', e);
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/ventas') }, { status: 500 });
  }
}

/**
 * Cobro atómico: venta + ítems + stock + (fiado CxC) + (tarjeta regalo) +
 * movimientos_inventario / IMEI + auditoría. Fiado no escribe ingresos/caja.
 */
export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');

    const body = await request.json().catch(() => ({}));
    const { montoTotal, costoTotal, canal, descripcion, items } = body;
    let canalNorm = String(canal || 'EFECTIVO').toUpperCase();
    const esFiado = canalNorm === 'FIADO';
    const fiado = body.fiado && typeof body.fiado === 'object' ? body.fiado : null;
    const tarjetaCodigo = String(body.tarjetaCodigo || body.giftCardCode || '').trim();
    const ubicacion = normalizarUbicacion(body.ubicacion);

    const id =
      String(body.id || '')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 40) || `v-${Date.now()}`;
    const createdAt =
      typeof body.createdAt === 'string' && !Number.isNaN(Date.parse(body.createdAt))
        ? body.createdAt
        : new Date().toISOString();
    const cliente =
      String(body.cliente || fiado?.cliente || '')
        .trim() || null;
    const monto = round(Number(montoTotal || 0));
    const costo = round(Number(costoTotal || 0));
    let partes: { canal: string; monto: number }[] | null = null;
    try {
      partes = esFiado ? null : normalizarPartes(body.partes, monto);
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : 'Pago dividido inválido' }, { status: 400 });
    }
    if (partes && partes.length > 1) canalNorm = 'MIXTO';
    const partesJson = partes ? JSON.stringify(partes) : '';
    const montoTarjeta = partes
      ? round(partes.filter((p) => p.canal === 'TARJETA').reduce((acc, p) => acc + p.monto, 0))
      : canalNorm === 'TARJETA'
        ? monto
        : 0;

    if (esFiado && !String(fiado?.cliente || body.cliente || '').trim()) {
      return NextResponse.json({ error: 'Fiado requiere cliente' }, { status: 400 });
    }

    const yaGuardada = await get('SELECT * FROM ventas WHERE id = ? AND "cuentaId" = ?', [id, cuentaId]);
    if (yaGuardada) {
      return NextResponse.json({ ...yaGuardada, repetida: true });
    }

    const pago = await transaction(async (tx) => {
      if (tarjetaCodigo) {
        const card = await tx.get<{ id: string; saldo: number; estado: string }>(
          `SELECT id, saldo, estado FROM tarjetas_regalo
           WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
          [cuentaId, tarjetaCodigo]
        );
        if (!card) throw new Error('Tarjeta de regalo no encontrada');
        if (String(card.estado).toUpperCase() !== 'ACTIVA') {
          throw new Error('Tarjeta de regalo inactiva');
        }
        if (Number(card.saldo || 0) + 1e-9 < monto) {
          throw new Error('Saldo insuficiente en tarjeta de regalo');
        }
        const nuevo = round(Number(card.saldo) - monto);
        await tx.run(
          `UPDATE tarjetas_regalo SET saldo = ?, estado = ? WHERE id = ? AND "cuentaId" = ?`,
          [nuevo, nuevo <= 0 ? 'AGOTADA' : 'ACTIVA', card.id, cuentaId]
        );
      }

      await tx.run(
        `INSERT INTO ventas
         (id, "createdAt", "montoTotal", "costoTotal", canal, descripcion, estado, "idempotencyKey", "cuentaId", cliente, ubicacion, partes)
         VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           "createdAt" = EXCLUDED."createdAt",
           "montoTotal" = EXCLUDED."montoTotal",
           "costoTotal" = EXCLUDED."costoTotal",
           canal = EXCLUDED.canal,
           descripcion = EXCLUDED.descripcion,
           estado = EXCLUDED.estado,
           "idempotencyKey" = EXCLUDED."idempotencyKey",
           cliente = EXCLUDED.cliente,
           ubicacion = EXCLUDED.ubicacion,
           partes = EXCLUDED.partes
         WHERE ventas."cuentaId" = EXCLUDED."cuentaId"`,
        [id, createdAt, monto, costo, canalNorm, String(descripcion || ''), `pos-${id}`, cuentaId, cliente, ubicacion, partesJson]
      );

      if (Array.isArray(items)) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i] as Record<string, unknown>;
          const qty = Number(it.quantity || 0);
          const productoId = String(it.productoId || '');
          const sku = String(it.sku || '');
          await tx.run(
            `INSERT INTO venta_items (id, "ventaId", "productoId", nombre, sku, quantity, precio, costo, "cuentaId")
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `${id}-i${i}`,
              id,
              productoId,
              String(it.nombre || 'Producto'),
              sku,
              qty,
              round(Number(it.precio || 0)),
              round(Number(it.costo || 0)),
              cuentaId,
            ]
          );
          if (productoId && qty > 0 && !productoId.startsWith('rapida-')) {
            const prod = await tx.get<{ stock: number; stockAlmacen: number }>(
              `SELECT stock, "stockAlmacen" FROM productos WHERE id = ? AND "cuentaId" = ?`,
              [productoId, cuentaId]
            );
            const disponible =
              ubicacion === 'Almacén' ? Number(prod?.stockAlmacen || 0) : Number(prod?.stock || 0);
            if (!prod || disponible + 1e-9 < qty) {
              throw new Error(`Sin stock en ${ubicacion}`);
            }
            if (ubicacion === 'Almacén') {
              await tx.run(
                `UPDATE productos SET "stockAlmacen" = GREATEST(0, "stockAlmacen" - ?) WHERE id = ? AND "cuentaId" = ?`,
                [qty, productoId, cuentaId]
              );
            } else {
              await tx.run(
                `UPDATE productos SET stock = GREATEST(0, stock - ?) WHERE id = ? AND "cuentaId" = ?`,
                [qty, productoId, cuentaId]
              );
            }
            await registrarMovimientoInventario(tx, {
              cuentaId,
              tipo: 'VENTA',
              sku,
              cantidad: qty,
              origen: ubicacion,
              destino: 'Vendido',
              refId: id,
              nota: String(it.nombre || ''),
            });
            if (sku) {
              await marcarUnidadesVendidasTx(tx, cuentaId, sku, qty, id, ubicacion);
            }
          }
        }
      }

      if (esFiado) {
        const cxcId = `cxc-${id}`;
        await tx.run(
          `INSERT INTO cuentas_por_cobrar
           (id, "createdAt", cliente, descripcion, monto, estado, "ventaId", telefono, "cuentaId")
           VALUES (?, ?, ?, ?, ?, 'ABIERTA', ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             cliente = EXCLUDED.cliente,
             descripcion = EXCLUDED.descripcion,
             monto = EXCLUDED.monto,
             telefono = EXCLUDED.telefono
           WHERE cuentas_por_cobrar."cuentaId" = EXCLUDED."cuentaId"`,
          [
            cxcId,
            createdAt,
            String(fiado?.cliente || cliente || 'Cliente').trim(),
            String(descripcion || ''),
            monto,
            id,
            String(fiado?.telefono || '').replace(/\D/g, '') || null,
            cuentaId,
          ]
        );
      }

      const pago =
        !esFiado && montoTarjeta > 0
          ? await registrarPagoEnTx(tx, { cuentaId, ventaId: id, montoBruto: montoTarjeta, createdAt })
          : null;

      await asentarVentaPorId(tx, cuentaId, id, usuario, Boolean(tarjetaCodigo));
      await registrarAuditoria(tx, {
        cuentaId,
        usuario,
        accion: esFiado ? 'FIADO' : 'COBRAR',
        entidad: 'venta',
        entidadId: id,
        detalle: `${canalNorm} S/ ${monto.toFixed(2)} · ${ubicacion}${pago ? ` · neto S/ ${pago.montoNeto.toFixed(2)}` : ''}${tarjetaCodigo ? ` · TG ${tarjetaCodigo}` : ''}`,
      });
      return pago;
    });

    const venta = await get('SELECT * FROM ventas WHERE id = ? AND "cuentaId" = ?', [id, cuentaId]);
    return NextResponse.json({ ...venta, pago });
  } catch (e) {
    console.error('POST /api/ventas error:', e);
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/ventas') }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });
    const estado = String(body.estado || 'SETTLED').toUpperCase();

    if (estado === 'ANULADA') {
      const deny = await exigirSupervisor(request, cuentaId);
      if (deny) return deny;
      await transaction(async (tx) => {
        const actual = await tx.get<{ estado?: string; canal?: string; ubicacion?: string }>(
          `SELECT estado, canal, ubicacion FROM ventas WHERE id = ? AND "cuentaId" = ?`,
          [id, cuentaId]
        );
        if (!actual) throw new Error('Venta no encontrada');
        if (String(actual.estado || '').toUpperCase() === 'ANULADA') return;
        const lugar = normalizarUbicacion(actual.ubicacion);
        const items = await tx.all<{ productoId?: string; quantity?: number; sku?: string }>(
          `SELECT "productoId", quantity, sku FROM venta_items WHERE "ventaId" = ? AND "cuentaId" = ?`,
          [id, cuentaId]
        );
        for (const it of items) {
          const productoId = String(it.productoId || '');
          const qty = Number(it.quantity || 0);
          if (!productoId || productoId.startsWith('rapida-') || qty <= 0) continue;
          if (lugar === 'Almacén') {
            await tx.run(
              `UPDATE productos SET "stockAlmacen" = "stockAlmacen" + ? WHERE id = ? AND "cuentaId" = ?`,
              [qty, productoId, cuentaId]
            );
          } else {
            await tx.run(`UPDATE productos SET stock = stock + ? WHERE id = ? AND "cuentaId" = ?`, [
              qty,
              productoId,
              cuentaId,
            ]);
          }
          await registrarMovimientoInventario(tx, {
            cuentaId,
            tipo: 'ANULACION',
            sku: String(it.sku || ''),
            cantidad: qty,
            origen: 'Vendido',
            destino: lugar,
            refId: id,
          });
        }
        await tx.run(`UPDATE ventas SET estado = 'ANULADA' WHERE id = ? AND "cuentaId" = ?`, [
          id,
          cuentaId,
        ]);
        if (String(actual.canal || '').toUpperCase() === 'FIADO') {
          await tx.run(
            `UPDATE cuentas_por_cobrar SET estado = 'PAGADA'
             WHERE "ventaId" = ? AND "cuentaId" = ? AND estado = 'ABIERTA'`,
            [id, cuentaId]
          );
        }
        if (String(actual.canal || '').toUpperCase() === 'TARJETA') {
          await tx.run(
            `UPDATE pagos SET estado = 'refunded', "updatedAt" = ?
             WHERE "ventaId" = ? AND "cuentaId" = ? AND estado NOT IN ('refunded', 'failed')`,
            [new Date().toISOString(), id, cuentaId]
          );
        }
        await revertirAsiento(tx, cuentaId, `venta:${id}`, usuario, `Anulación ${id}`);
        await registrarAuditoria(tx, {
          cuentaId,
          usuario,
          accion: 'ANULAR_VENTA',
          entidad: 'venta',
          entidadId: id,
        });
      });
      return NextResponse.json({ ok: true });
    }

    await run(`UPDATE ventas SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [estado, id, cuentaId]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/ventas') }, { status: 500 });
  }
}
