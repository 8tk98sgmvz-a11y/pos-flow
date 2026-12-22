import { randomBytes } from 'crypto';
import QRCode from 'qrcode';
import type { DbTx } from '@/lib/db';
import { get, transaction } from '@/lib/db';
import { normalizarUbicacion } from '@/lib/inventario/ubicacion';
import { money } from '@/lib/money';
import { calcularLiquidacion, NOMBRES_PASARELA, type EstadoPago, type ProveedorPago } from '@/lib/services/pagos/contrato';
import { cargoPagadoPorToken, crearLinkCulqi } from '@/lib/services/pagos/proveedores/culqi';
import { crearSesionIzipay } from '@/lib/services/pagos/proveedores/izipay';
import { marcarUnidadesVendidasTx, registrarMovimientoInventario } from '@/lib/services/server/inventario';
import { registrarAuditoria } from '@/lib/services/server/auditoria';
import { asentarVentaPorId } from '@/lib/services/server/ledger';
import { aplicarWebhook, configActiva, configDe } from '@/lib/services/server/pagos';

type Linea = {
  productoId: string;
  nombre: string;
  sku: string;
  quantity: number;
  precio: number;
  costo: number;
};

type FilaCobro = {
  id: string;
  ventaId: string;
  cuentaId: string;
  proveedor: string;
  referenciaExterna: string;
  estado: string;
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
  urlPago: string;
  cobroToken: string;
  checkoutJson: string;
};

function vista(fila: FilaCobro) {
  const proveedor = (fila.proveedor === 'culqi' || fila.proveedor === 'izipay' ? fila.proveedor : 'manual') as ProveedorPago;
  return {
    pagoId: fila.id,
    ventaId: fila.ventaId,
    proveedor,
    nombre: NOMBRES_PASARELA[proveedor],
    estado: String(fila.estado || 'pending') as EstadoPago,
    montoBruto: Number(fila.montoBruto || 0),
    comisionPct: Number(fila.comisionPct || 0),
    comisionMonto: Number(fila.comisionMonto || 0),
    montoNeto: Number(fila.montoNeto || 0),
    url: fila.urlPago,
    referenciaExterna: fila.referenciaExterna,
  };
}

async function leerPorId(cuentaId: string, pagoId: string) {
  return get<FilaCobro>(
    `SELECT id, "ventaId", "cuentaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", "urlPago", "cobroToken", "checkoutJson"
     FROM pagos WHERE id = ? AND "cuentaId" = ?`,
    [pagoId, cuentaId]
  );
}

async function leerPorToken(token: string) {
  return get<FilaCobro>(
    `SELECT id, "ventaId", "cuentaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", "urlPago", "cobroToken", "checkoutJson"
     FROM pagos WHERE "cobroToken" = ?`,
    [token]
  );
}

async function preciosDe(cuentaId: string, items: { productoId?: string; quantity?: number }[], ubicacionRaw?: string) {
  const ubicacion = normalizarUbicacion(ubicacionRaw);
  if (!Array.isArray(items) || items.length === 0) throw new Error('El carrito está vacío');
  if (items.length > 40) throw new Error('Demasiados productos en el carrito');
  const lineas: Linea[] = [];
  let monto = 0;
  let costo = 0;
  for (const raw of items) {
    const productoId = String(raw?.productoId || '');
    const quantity = Math.round(Number(raw?.quantity));
    if (!productoId || productoId.startsWith('rapida-') || quantity < 1 || quantity > 999) {
      throw new Error('El link cobra productos del catálogo, con el precio guardado en la tienda.');
    }
    const prod = await get<{
      nombre: string;
      precio: number;
      costo: number;
      stock: number;
      stockAlmacen: number;
      sku: string;
    }>(
      `SELECT nombre, precio, costo, stock, "stockAlmacen", sku FROM productos WHERE id = ? AND "cuentaId" = ?`,
      [productoId, cuentaId]
    );
    if (!prod) throw new Error('Un producto del carrito ya no existe');
    const disponible = ubicacion === 'Almacén' ? Number(prod.stockAlmacen || 0) : Number(prod.stock || 0);
    if (disponible + 1e-9 < quantity) throw new Error(`Sin stock de ${prod.nombre} en ${ubicacion}`);
    const precio = money(Number(prod.precio || 0));
    const costoU = money(Number(prod.costo || 0));
    monto = money(monto + precio * quantity);
    costo = money(costo + costoU * quantity);
    lineas.push({
      productoId,
      nombre: String(prod.nombre || 'Producto'),
      sku: String(prod.sku || ''),
      quantity,
      precio,
      costo: costoU,
    });
  }
  if (monto <= 0) throw new Error('El monto del cobro tiene que ser mayor a cero');
  return { ubicacion, lineas, monto, costo };
}

export async function crearIntentoCobro(
  cuentaId: string,
  origen: string,
  input: { items: { productoId?: string; quantity?: number }[]; ubicacion?: string }
) {
  const activa = await configActiva(cuentaId);
  if (activa.proveedor === 'manual' || activa.modo === 'manual') {
    throw new Error('El POS físico registra el cobro al instante. El link es para Izipay o Culqi.');
  }
  const { ubicacion, lineas, monto, costo } = await preciosDe(cuentaId, input.items, input.ubicacion);
  const liquidacion = calcularLiquidacion(monto, activa.comisionPct);
  const ventaId = `v-${Date.now()}`;
  const cobroToken = randomBytes(9).toString('hex');
  const ahora = new Date().toISOString();
  const descripcion = lineas.map((l) => `${l.nombre} x${l.quantity}`).join(', ').slice(0, 240);

  let referencia = '';
  let url = '';
  let checkoutJson = '';
  if (activa.proveedor === 'culqi') {
    const link = await crearLinkCulqi(activa, monto, `POS ${cobroToken}`);
    referencia = link.id;
    url = link.url;
  } else if (activa.proveedor === 'izipay') {
    const orderNumber = String(Date.now()).slice(-10);
    const sesion = await crearSesionIzipay(activa, monto, orderNumber);
    referencia = orderNumber;
    url = `${origen.replace(/\/$/, '')}/cobro/${cobroToken}`;
    checkoutJson = JSON.stringify(sesion);
  } else {
    throw new Error('Esta pasarela no genera links');
  }

  const qr = await QRCode.toDataURL(url, { margin: 1, width: 280, errorCorrectionLevel: 'M' });
  const pagoId = `pago-${ventaId}`;

  await transaction(async (tx) => {
    await tx.run(
      `INSERT INTO ventas
       (id, "createdAt", "montoTotal", "costoTotal", canal, descripcion, estado, "idempotencyKey", "cuentaId", cliente, ubicacion)
       VALUES (?, ?, ?, ?, 'TARJETA', ?, 'ESPERA_PAGO', ?, ?, NULL, ?)`,
      [ventaId, ahora, liquidacion.montoBruto, costo, descripcion, `link-${cobroToken}`, cuentaId, ubicacion]
    );
    for (let i = 0; i < lineas.length; i++) {
      const it = lineas[i];
      await tx.run(
        `INSERT INTO venta_items (id, "ventaId", "productoId", nombre, sku, quantity, precio, costo, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [`${ventaId}-i${i}`, ventaId, it.productoId, it.nombre, it.sku, it.quantity, it.precio, it.costo, cuentaId]
      );
    }
    await tx.run(
      `INSERT INTO pagos
       (id, "cuentaId", "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt", "updatedAt", "urlPago", "cobroToken", "checkoutJson")
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pagoId,
        cuentaId,
        ventaId,
        activa.proveedor,
        referencia,
        liquidacion.montoBruto,
        liquidacion.comisionPct,
        liquidacion.comisionMonto,
        liquidacion.montoNeto,
        activa.modo,
        ahora,
        ahora,
        url,
        cobroToken,
        checkoutJson,
      ]
    );
  });

  return {
    pagoId,
    ventaId,
    url,
    qr,
    estado: 'pending' as const,
    proveedor: activa.proveedor,
    nombre: NOMBRES_PASARELA[activa.proveedor],
    ...liquidacion,
  };
}

/** Al confirmar el pago: descuenta stock una sola vez y deja la venta cobrada. */
export async function liquidarVentaEspera(tx: DbTx, cuentaId: string, ventaId: string) {
  if (!ventaId) return;
  const venta = await tx.get<{ estado: string; ubicacion: string }>(
    `SELECT estado, ubicacion FROM ventas WHERE id = ? AND "cuentaId" = ? FOR UPDATE`,
    [ventaId, cuentaId]
  );
  if (!venta || String(venta.estado || '').toUpperCase() !== 'ESPERA_PAGO') return;
  const ubicacion = normalizarUbicacion(venta.ubicacion);
  const items = await tx.all<{ productoId: string; nombre: string; sku: string; quantity: number }>(
    `SELECT "productoId", nombre, sku, quantity FROM venta_items WHERE "ventaId" = ? AND "cuentaId" = ?`,
    [ventaId, cuentaId]
  );
  for (const it of items) {
    const qty = Number(it.quantity || 0);
    const productoId = String(it.productoId || '');
    if (!productoId || qty <= 0 || productoId.startsWith('rapida-')) continue;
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
      sku: it.sku,
      cantidad: qty,
      origen: ubicacion,
      destino: 'Vendido',
      refId: ventaId,
      nota: it.nombre,
    });
    if (it.sku) await marcarUnidadesVendidasTx(tx, cuentaId, it.sku, qty, ventaId, ubicacion);
  }
  await tx.run(
    `UPDATE ventas SET estado = 'PENDING' WHERE id = ? AND "cuentaId" = ? AND upper(estado) = 'ESPERA_PAGO'`,
    [ventaId, cuentaId]
  );
  await asentarVentaPorId(tx, cuentaId, ventaId, 'pasarela');
  await registrarAuditoria(tx, {
    cuentaId,
    usuario: 'pasarela',
    accion: 'COBRAR',
    entidad: 'venta',
    entidadId: ventaId,
    detalle: `Link confirmado · ${ubicacion}`,
  });
}

export async function consultarIntento(cuentaId: string, pagoId: string) {
  let fila = await leerPorId(cuentaId, pagoId);
  if (!fila) throw new Error('Cobro no encontrado');
  if (fila.estado === 'pending' && fila.proveedor === 'culqi' && fila.cobroToken) {
    const config = await configDe(cuentaId, 'culqi');
    const pagado = await cargoPagadoPorToken(config, fila.cobroToken, Number(fila.montoBruto || 0)).catch(() => false);
    if (pagado) {
      await transaction(async (tx) => {
        await tx.run(
          `UPDATE pagos SET estado = 'paid', "updatedAt" = ? WHERE id = ? AND "cuentaId" = ? AND estado = 'pending'`,
          [new Date().toISOString(), fila!.id, cuentaId]
        );
        await liquidarVentaEspera(tx, cuentaId, fila!.ventaId);
      });
      fila = await leerPorId(cuentaId, pagoId);
    }
  }
  if (!fila) throw new Error('Cobro no encontrado');
  return vista(fila);
}

export async function cancelarIntento(cuentaId: string, pagoId: string) {
  const fila = await leerPorId(cuentaId, pagoId);
  if (!fila) throw new Error('Cobro no encontrado');
  if (fila.estado !== 'pending') throw new Error('Este cobro ya no se puede cancelar');
  await transaction(async (tx) => {
    await tx.run(
      `UPDATE pagos SET estado = 'failed', "updatedAt" = ? WHERE id = ? AND "cuentaId" = ? AND estado = 'pending'`,
      [new Date().toISOString(), pagoId, cuentaId]
    );
    await tx.run(
      `UPDATE ventas SET estado = 'ANULADA' WHERE id = ? AND "cuentaId" = ? AND upper(estado) = 'ESPERA_PAGO'`,
      [fila.ventaId, cuentaId]
    );
  });
  const actual = await leerPorId(cuentaId, pagoId);
  return vista(actual || { ...fila, estado: 'failed' });
}

export async function leerCobroPublico(token: string) {
  const fila = await leerPorToken(token);
  if (!fila) return null;
  let checkout: {
    transactionId: string;
    orderNumber: string;
    authorization: string;
    merchantCode: string;
    amount: string;
    keyRsa: string;
    modo: string;
    fecha: string;
  } | null = null;
  if (fila.proveedor === 'izipay' && fila.estado === 'pending' && fila.checkoutJson) {
    try {
      const parsed = JSON.parse(fila.checkoutJson) as Record<string, string>;
      if (parsed.authorization && parsed.keyRsa && parsed.merchantCode) {
        checkout = {
          transactionId: String(parsed.transactionId || ''),
          orderNumber: String(parsed.orderNumber || ''),
          authorization: parsed.authorization,
          merchantCode: parsed.merchantCode,
          amount: String(parsed.amount || ''),
          keyRsa: parsed.keyRsa,
          modo: String(parsed.modo || 'sandbox'),
          fecha: String(parsed.fecha || ''),
        };
      }
    } catch {
      checkout = null;
    }
  }
  return { ...vista(fila), checkout };
}

export async function avisoCobroPublico(token: string, raw: string, firma: string) {
  const fila = await leerPorToken(token);
  if (!fila) throw new Error('Cobro no encontrado');
  return aplicarWebhook(fila.cuentaId, fila.proveedor, raw, firma);
}
