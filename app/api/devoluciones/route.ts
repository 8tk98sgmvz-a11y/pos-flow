import { NextResponse } from 'next/server';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { transaction, type DbTx } from '@/lib/db';
import { money } from '@/lib/money';
import { normalizarUbicacion } from '@/lib/inventario/ubicacion';
import { registrarAuditoria } from '@/lib/services/server/auditoria';
import {
  marcarUnidadesVendidasTx,
  registrarMovimientoInventario,
} from '@/lib/services/server/inventario';
import { registrarPagoEnTx } from '@/lib/services/server/pagos';
import { asentarAjusteFiado, asentarVentaPorId } from '@/lib/services/server/ledger';

export const dynamic = 'force-dynamic';

type LineaIn = {
  productoId?: string;
  quantity?: number;
  destino?: string;
};

type CambioIn = {
  productoId?: string;
  quantity?: number;
};

const CANALES = new Set(['EFECTIVO', 'YAPE', 'PLIN', 'TARJETA', 'FIADO', 'TRANSFERENCIA', 'CCI']);

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json().catch(() => ({}));
    const ventaId = String(body.ventaId || '').trim();
    if (!ventaId) return NextResponse.json({ error: 'Falta el ticket' }, { status: 400 });

    const resultado = await transaction(async (tx) => {
      const venta = await tx.get<{
        id: string;
        estado?: string;
        canal?: string;
        ubicacion?: string;
        cliente?: string;
      }>(`SELECT id, estado, canal, ubicacion, cliente FROM ventas WHERE id = ? AND "cuentaId" = ?`, [
        ventaId,
        cuentaId,
      ]);
      if (!venta) throw new Error('Venta no encontrada');
      const estadoVenta = String(venta.estado || '').toUpperCase();
      if (estadoVenta === 'ANULADA' || estadoVenta === 'ESPERA_PAGO' || estadoVenta === 'DEVOLUCION') {
        throw new Error('Esa venta no se puede devolver');
      }
      const lugar = normalizarUbicacion(venta.ubicacion);
      const canalOriginal = String(venta.canal || 'EFECTIVO').toUpperCase();
      const canal = CANALES.has(String(body.canal || '').toUpperCase())
        ? String(body.canal).toUpperCase()
        : canalOriginal === 'MIXTO'
          ? 'EFECTIVO'
          : canalOriginal;

      const vendidos = await tx.all<{
        productoId: string;
        nombre: string;
        sku: string;
        quantity: number;
        precio: number;
        costo: number;
      }>(
        `SELECT "productoId", nombre, sku, quantity, precio, costo
         FROM venta_items WHERE "ventaId" = ? AND "cuentaId" = ?`,
        [ventaId, cuentaId]
      );
      const ya = await tx.all<{ productoId: string; qty: number }>(
        `SELECT di."productoId" AS "productoId", COALESCE(SUM(di.quantity), 0) AS qty
         FROM devolucion_items di
         JOIN devoluciones d ON d.id = di."devolucionId" AND d."cuentaId" = di."cuentaId"
         WHERE d."ventaId" = ? AND d."cuentaId" = ?
         GROUP BY di."productoId"`,
        [ventaId, cuentaId]
      );
      const devuelto = new Map(ya.map((r) => [String(r.productoId || ''), Number(r.qty || 0)]));
      const porProducto = new Map<string, (typeof vendidos)[number]>();
      for (const item of vendidos) {
        const id = String(item.productoId || '');
        const prev = porProducto.get(id);
        if (!prev) porProducto.set(id, { ...item, quantity: Number(item.quantity || 0) });
        else prev.quantity = Number(prev.quantity || 0) + Number(item.quantity || 0);
      }

      const pedidas = (Array.isArray(body.lineas) ? body.lineas : []) as LineaIn[];
      const lineas = pedidas
        .map((l) => ({
          productoId: String(l.productoId || ''),
          quantity: Number(l.quantity || 0),
          destino: String(l.destino || 'stock') === 'merma' ? 'merma' : 'stock',
        }))
        .filter((l) => l.productoId && l.quantity > 0);
      if (!lineas.length) throw new Error('Elige qué regresa');

      const ahora = new Date().toISOString();
      const devId = `dev-${Date.now()}`;
      let montoDevuelto = 0;
      let costoDevuelto = 0;
      const nombres: string[] = [];

      for (const linea of lineas) {
        const origen = porProducto.get(linea.productoId);
        if (!origen) throw new Error('Ese producto no está en el ticket');
        const queda = Number(origen.quantity || 0) - (devuelto.get(linea.productoId) || 0);
        if (linea.quantity - queda > 0.0001) throw new Error(`Solo quedan ${queda} de ${origen.nombre}`);
        const precio = Number(origen.precio || 0);
        const costo = Number(origen.costo || 0);
        montoDevuelto = money(montoDevuelto + precio * linea.quantity);
        costoDevuelto = money(costoDevuelto + costo * linea.quantity);
        nombres.push(`${origen.nombre} x${linea.quantity}`);
        await tx.run(
          `INSERT INTO devolucion_items
           (id, "devolucionId", "productoId", nombre, sku, quantity, precio, costo, destino, "cuentaId")
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `${devId}-${linea.productoId}`,
            devId,
            linea.productoId,
            origen.nombre,
            String(origen.sku || ''),
            linea.quantity,
            precio,
            costo,
            linea.destino,
            cuentaId,
          ]
        );
        if (!linea.productoId.startsWith('rapida-')) {
          if (linea.destino === 'stock') {
            if (lugar === 'Almacén') {
              await tx.run(
                `UPDATE productos SET "stockAlmacen" = "stockAlmacen" + ? WHERE id = ? AND "cuentaId" = ?`,
                [linea.quantity, linea.productoId, cuentaId]
              );
            } else {
              await tx.run(`UPDATE productos SET stock = stock + ? WHERE id = ? AND "cuentaId" = ?`, [
                linea.quantity,
                linea.productoId,
                cuentaId,
              ]);
            }
            await reponerSeries(tx, cuentaId, String(origen.sku || ''), linea.quantity, lugar);
          } else {
            await marcarMerma(tx, cuentaId, String(origen.sku || ''), linea.quantity, lugar);
          }
          await registrarMovimientoInventario(tx, {
            cuentaId,
            tipo: linea.destino === 'merma' ? 'MERMA' : 'DEVOLUCION',
            sku: String(origen.sku || ''),
            cantidad: linea.quantity,
            origen: 'Vendido',
            destino: linea.destino === 'merma' ? 'Merma' : lugar,
            refId: devId,
            nota: origen.nombre,
          });
        }
      }

      const cambios = (Array.isArray(body.cambios) ? body.cambios : []) as CambioIn[];
      let montoCambio = 0;
      let costoCambio = 0;
      const itemsCambio: {
        productoId: string;
        nombre: string;
        sku: string;
        quantity: number;
        precio: number;
        costo: number;
      }[] = [];
      for (const cambio of cambios) {
        const productoId = String(cambio.productoId || '');
        const qty = Number(cambio.quantity || 0);
        if (!productoId || qty <= 0) continue;
        const prod = await tx.get<{
          id: string;
          nombre: string;
          sku: string;
          precio: number;
          costo: number;
          stock: number;
          stockAlmacen: number;
        }>(`SELECT id, nombre, sku, precio, costo, stock, "stockAlmacen" FROM productos WHERE id = ? AND "cuentaId" = ?`, [
          productoId,
          cuentaId,
        ]);
        if (!prod) throw new Error('El producto de cambio no existe');
        const disponible = lugar === 'Almacén' ? Number(prod.stockAlmacen || 0) : Number(prod.stock || 0);
        if (disponible + 1e-9 < qty) throw new Error(`Sin stock de ${prod.nombre} en ${lugar}`);
        if (lugar === 'Almacén') {
          await tx.run(
            `UPDATE productos SET "stockAlmacen" = GREATEST(0, "stockAlmacen" - ?) WHERE id = ? AND "cuentaId" = ?`,
            [qty, productoId, cuentaId]
          );
        } else {
          await tx.run(`UPDATE productos SET stock = GREATEST(0, stock - ?) WHERE id = ? AND "cuentaId" = ?`, [
            qty,
            productoId,
            cuentaId,
          ]);
        }
        await registrarMovimientoInventario(tx, {
          cuentaId,
          tipo: 'CAMBIO',
          sku: String(prod.sku || ''),
          cantidad: qty,
          origen: lugar,
          destino: 'Vendido',
          refId: devId,
          nota: prod.nombre,
        });
        if (prod.sku) await marcarUnidadesVendidasTx(tx, cuentaId, prod.sku, qty, devId, lugar);
        montoCambio = money(montoCambio + Number(prod.precio || 0) * qty);
        costoCambio = money(costoCambio + Number(prod.costo || 0) * qty);
        itemsCambio.push({
          productoId,
          nombre: prod.nombre,
          sku: String(prod.sku || ''),
          quantity: qty,
          precio: Number(prod.precio || 0),
          costo: Number(prod.costo || 0),
        });
        nombres.push(`cambio ${prod.nombre} x${qty}`);
      }

      const neto = money(montoCambio - montoDevuelto);
      const costoNeto = money(costoCambio - costoDevuelto);
      const nota = String(body.nota || '').trim();
      await tx.run(
        `INSERT INTO devoluciones (id, "createdAt", "ventaId", canal, monto, nota, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [devId, ahora, ventaId, canal, neto, nota, cuentaId]
      );

      const ajusteId = `${devId}-aj`;
      let mensaje = 'Cambio parejo. No entra ni sale dinero.';
      let pago = null;
      if (canal === 'FIADO' || canalOriginal === 'FIADO') {
        await tx.run(
          `UPDATE cuentas_por_cobrar
           SET monto = GREATEST(0, monto + ?),
               estado = CASE WHEN GREATEST(0, monto + ?) <= 0.009 THEN 'PAGADA' ELSE estado END
           WHERE "ventaId" = ? AND "cuentaId" = ? AND estado = 'ABIERTA'`,
          [neto, neto, ventaId, cuentaId]
        );
        mensaje =
          neto < -0.009
            ? `Fiado reducido S/ ${Math.abs(neto).toFixed(2)}. No sale de caja.`
            : neto > 0.009
              ? `Fiado aumentado S/ ${neto.toFixed(2)}. No entra a caja.`
              : mensaje;
        await asentarAjusteFiado(tx, {
          cuentaId,
          usuario,
          devolucionId: devId,
          neto,
          costo: costoNeto,
          createdAt: ahora,
        });
      } else if (Math.abs(neto) > 0.009) {
        const estado = neto < 0 ? 'DEVOLUCION' : 'PENDING';
        const descripcion = `${neto < 0 ? 'Devolución' : 'Cambio'} ${ventaId} · ${nombres.join(', ')}`;
        await tx.run(
          `INSERT INTO ventas
           (id, "createdAt", "montoTotal", "costoTotal", canal, descripcion, estado, "idempotencyKey", "cuentaId", cliente, ubicacion, partes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
          [
            ajusteId,
            ahora,
            neto,
            costoNeto,
            canal,
            descripcion,
            estado,
            `dev-${devId}`,
            cuentaId,
            venta.cliente || null,
            lugar,
          ]
        );
        for (let i = 0; i < itemsCambio.length; i += 1) {
          const it = itemsCambio[i];
          await tx.run(
            `INSERT INTO venta_items (id, "ventaId", "productoId", nombre, sku, quantity, precio, costo, "cuentaId")
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [ajusteId + `-c${i}`, ajusteId, it.productoId, it.nombre, it.sku, it.quantity, it.precio, it.costo, cuentaId]
          );
        }
        if (neto > 0 && canal === 'TARJETA') {
          pago = await registrarPagoEnTx(tx, { cuentaId, ventaId: ajusteId, montoBruto: neto, createdAt: ahora });
        }
        await asentarVentaPorId(tx, cuentaId, ajusteId, usuario);
        mensaje = mensajeDe(neto, canal);
      }

      await registrarAuditoria(tx, {
        cuentaId,
        usuario,
        accion: 'DEVOLVER',
        entidad: 'venta',
        entidadId: ventaId,
        detalle: mensaje,
      });
      return { mensaje, neto, canal, pago };
    });

    return NextResponse.json({ ok: true, ...resultado });
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'No se pudo registrar la devolución';
    const status = mensaje.includes('no ') || mensaje.includes('Falta') || mensaje.includes('Solo') || mensaje.includes('Sin stock') || mensaje.includes('no está') || mensaje.includes('no existe') || mensaje.includes('no se puede') ? 400 : 500;
    return NextResponse.json({ error: mensaje }, { status });
  }
}

function mensajeDe(neto: number, canal: string) {
  const monto = Math.abs(neto).toFixed(2);
  if (neto < 0 && canal === 'EFECTIVO') return `Reembolso S/ ${monto} en efectivo. Sale de caja.`;
  if (neto < 0 && (canal === 'YAPE' || canal === 'PLIN')) return `Reembolso S/ ${monto} por ${canal === 'YAPE' ? 'Yape' : 'Plin'}. Sale de caja.`;
  if (neto < 0 && (canal === 'TRANSFERENCIA' || canal === 'CCI')) return `Reembolso S/ ${monto} por ${canal === 'CCI' ? 'CCI' : 'Transferencia'}. Sale de Interbank.`;
  if (neto < 0 && canal === 'TARJETA') return `Reembolso S/ ${monto} con tarjeta. Baja lo pendiente de liquidar. No sale de caja.`;
  if (neto > 0 && canal === 'TARJETA') return `Diferencia S/ ${monto} con tarjeta. Queda por liquidar.`;
  if (neto > 0 && canal === 'EFECTIVO') return `Diferencia S/ ${monto} en efectivo. Entra a caja.`;
  if (neto > 0) return `Diferencia S/ ${monto}. Entra a caja.`;
  return 'Listo';
}

async function reponerSeries(
  tx: DbTx,
  cuentaId: string,
  sku: string,
  qty: number,
  lugar: string
) {
  if (!sku || qty <= 0) return;
  const filas = await tx.all<{ id: string }>(
    `SELECT id FROM unidades
     WHERE "cuentaId" = ? AND lower(sku) = lower(?) AND estado = 'VENDIDA' AND ubicacion = ?
     ORDER BY "vendidaAt" DESC
     LIMIT ?`,
    [cuentaId, sku, lugar, Math.ceil(qty)]
  );
  for (const fila of filas) {
    await tx.run(`UPDATE unidades SET estado = 'EN_TIENDA', "vendidaAt" = NULL WHERE id = ? AND "cuentaId" = ?`, [
      fila.id,
      cuentaId,
    ]);
  }
}

async function marcarMerma(
  tx: DbTx,
  cuentaId: string,
  sku: string,
  qty: number,
  lugar: string
) {
  if (!sku || qty <= 0) return;
  const filas = await tx.all<{ id: string }>(
    `SELECT id FROM unidades
     WHERE "cuentaId" = ? AND lower(sku) = lower(?) AND estado = 'VENDIDA' AND ubicacion = ?
     ORDER BY "vendidaAt" DESC
     LIMIT ?`,
    [cuentaId, sku, lugar, Math.ceil(qty)]
  );
  for (const fila of filas) {
    await tx.run(`UPDATE unidades SET estado = 'MERMA' WHERE id = ? AND "cuentaId" = ?`, [fila.id, cuentaId]);
  }
}
