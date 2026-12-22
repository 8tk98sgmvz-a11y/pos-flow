import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import type { DbTx } from '@/lib/db';
import { all, get, run, transaction } from '@/lib/db';
import { adaptadorDe } from '@/lib/services/pagos/adaptadores';
import { mensajeConexionCulqi } from '@/lib/services/pagos/proveedores/culqi';
import { mensajeConexionIzipay } from '@/lib/services/pagos/proveedores/izipay';
import {
  calcularLiquidacion,
  esProveedor,
  estadoConexion,
  NOMBRES_PASARELA,
  normalizarEstado,
  PROVEEDORES,
  rutaWebhook,
  urlWebhookPublica,
  type ConfigPasarela,
  type ModoPasarela,
  type PagoVista,
  type PasarelaPublica,
  type ProveedorPago,
} from '@/lib/services/pagos/contrato';

type FilaPasarela = {
  proveedor: string;
  modo: string;
  activo: number | boolean;
  shopId: string;
  publicKey: string;
  secretCipher: string;
  comisionPct: number;
  cuentaBanco: string;
  webhookToken: string;
  llaveRsa: string;
};

type FilaPago = {
  id: string;
  ventaId: string;
  proveedor: string;
  referenciaExterna: string;
  estado: string;
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
  modo: string;
  createdAt: string;
};

function claveCifrado() {
  const material = process.env.PAGOS_CIPHER_KEY || process.env.DATABASE_URL || 'pos-flow-pagos';
  return createHash('sha256').update(material).digest();
}

function cifrar(texto: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', claveCifrado(), iv);
  const enc = Buffer.concat([cipher.update(texto, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

function descifrar(payload: string) {
  const buf = Buffer.from(payload, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', claveCifrado(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

function modoDe(raw: string): ModoPasarela {
  if (raw === 'sandbox' || raw === 'produccion' || raw === 'manual') return raw;
  return 'manual';
}

function aConfig(fila: FilaPasarela): ConfigPasarela {
  const proveedor = esProveedor(fila.proveedor) ? fila.proveedor : 'manual';
  let secreto = '';
  if (fila.secretCipher) {
    try {
      secreto = descifrar(fila.secretCipher);
    } catch {
      secreto = '';
    }
  }
  return {
    proveedor,
    modo: modoDe(fila.modo),
    activo: Boolean(fila.activo),
    shopId: String(fila.shopId || ''),
    publicKey: String(fila.publicKey || ''),
    secreto,
    secretoConfigurado: Boolean(fila.secretCipher),
    llaveRsa: String(fila.llaveRsa || ''),
    comisionPct: Number(fila.comisionPct || 0),
    cuentaBanco: String(fila.cuentaBanco || ''),
  };
}

function aPublica(config: ConfigPasarela, token: string, origen: string): PasarelaPublica {
  const { secreto: _secreto, ...resto } = config;
  return {
    ...resto,
    nombre: NOMBRES_PASARELA[config.proveedor],
    estadoConexion: estadoConexion(config),
    rutaWebhook: rutaWebhook(config.proveedor, token),
    urlWebhook: urlWebhookPublica(origen, config.proveedor, token),
  };
}

function aPago(fila: FilaPago): PagoVista {
  const proveedor = esProveedor(fila.proveedor) ? fila.proveedor : 'manual';
  return {
    id: fila.id,
    ventaId: String(fila.ventaId || ''),
    proveedor,
    referenciaExterna: fila.referenciaExterna,
    estado: normalizarEstado(fila.estado),
    montoBruto: Number(fila.montoBruto || 0),
    comisionPct: Number(fila.comisionPct || 0),
    comisionMonto: Number(fila.comisionMonto || 0),
    montoNeto: Number(fila.montoNeto || 0),
    modo: modoDe(fila.modo),
    createdAt: fila.createdAt,
  };
}

async function asegurarFilas(cuentaId: string, tx?: DbTx) {
  const q = tx || { run, get, all };
  for (const proveedor of PROVEEDORES) {
    const modo = proveedor === 'manual' ? 'manual' : 'sandbox';
    await q.run(
      `INSERT INTO pasarelas
        (id, "cuentaId", proveedor, modo, activo, "shopId", "publicKey", "secretCipher", "comisionPct", "cuentaBanco", "webhookToken", "llaveRsa")
       VALUES (?, ?, ?, ?, 0, '', '', '', ?, '', ?, '')
       ON CONFLICT (id) DO NOTHING`,
      [`${cuentaId}:${proveedor}`, cuentaId, proveedor, modo, 0, randomBytes(18).toString('hex')]
    );
  }
  const vacios = await q.all<{ id: string }>(
    `SELECT id FROM pasarelas WHERE "cuentaId" = ? AND COALESCE("webhookToken", '') = ''`,
    [cuentaId]
  );
  for (const fila of vacios) {
    await q.run(`UPDATE pasarelas SET "webhookToken" = ? WHERE id = ? AND "cuentaId" = ?`, [
      randomBytes(18).toString('hex'),
      fila.id,
      cuentaId,
    ]);
  }
}

async function buscarPagoAviso(
  tx: DbTx,
  cuentaId: string,
  proveedor: string,
  referencia: string,
  aliases: string[]
) {
  const claves = [referencia, ...aliases].map((c) => c.trim()).filter(Boolean);
  for (const clave of claves) {
    const fila = await tx.get<FilaPago>(
      `SELECT id, "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt"
       FROM pagos WHERE "cuentaId" = ? AND proveedor = ? AND ("referenciaExterna" = ? OR "cobroToken" = ?)`,
      [cuentaId, proveedor, clave, clave]
    );
    if (fila) return fila;
  }
  return undefined;
}

export async function configDe(cuentaId: string, proveedor: ProveedorPago) {
  await asegurarFilas(cuentaId);
  const fila = await leerFila(cuentaId, proveedor);
  if (!fila) throw new Error('Pasarela no encontrada');
  return aConfig(fila);
}

export async function configActiva(cuentaId: string) {
  await asegurarFilas(cuentaId);
  const fila = await get<FilaPasarela>(
    `SELECT proveedor, modo, activo, "shopId", "publicKey", "secretCipher", "comisionPct", "cuentaBanco", "webhookToken", "llaveRsa"
     FROM pasarelas WHERE "cuentaId" = ? AND activo = 1 LIMIT 1`,
    [cuentaId]
  );
  if (fila) return aConfig(fila);
  const manual = await leerFila(cuentaId, 'manual');
  if (!manual) throw new Error('No hay pasarela configurada');
  return { ...aConfig(manual), activo: true, modo: 'manual' as const };
}

async function leerFila(cuentaId: string, proveedor: ProveedorPago, tx?: DbTx) {
  const q = tx || { get };
  return q.get<FilaPasarela>(
    `SELECT proveedor, modo, activo, "shopId", "publicKey", "secretCipher", "comisionPct", "cuentaBanco", "webhookToken", "llaveRsa"
     FROM pasarelas WHERE id = ? AND "cuentaId" = ?`,
    [`${cuentaId}:${proveedor}`, cuentaId]
  );
}

/** Quita el cobro de prueba (simref-) y la cuenta bancaria de ejemplo. No toca ventas reales. */
async function limpiarDatosDePrueba(cuentaId: string) {
  const falsos = await all<{ id: string }>(
    `SELECT id FROM pagos
     WHERE "cuentaId" = ? AND COALESCE("ventaId", '') = '' AND "referenciaExterna" LIKE 'simref-%'`,
    [cuentaId]
  );
  for (const fila of falsos) {
    await run(`DELETE FROM pagos_eventos WHERE "pagoId" = ? AND "cuentaId" = ?`, [fila.id, cuentaId]);
    await run(`DELETE FROM pagos WHERE id = ? AND "cuentaId" = ?`, [fila.id, cuentaId]);
  }
  await run(
    `UPDATE pasarelas SET "cuentaBanco" = '' WHERE "cuentaId" = ? AND "cuentaBanco" LIKE '%191-12345678%'`,
    [cuentaId]
  );
  await run(
    `UPDATE pasarelas SET "comisionPct" = 0
     WHERE "cuentaId" = ? AND proveedor = 'izipay' AND "comisionPct" = 3.5
       AND COALESCE("shopId", '') = '' AND COALESCE("publicKey", '') = '' AND COALESCE("secretCipher", '') = ''`,
    [cuentaId]
  );
  await run(
    `UPDATE pasarelas SET "comisionPct" = 0
     WHERE "cuentaId" = ? AND proveedor = 'culqi' AND "comisionPct" = 3.44
       AND COALESCE("shopId", '') = '' AND COALESCE("publicKey", '') = '' AND COALESCE("secretCipher", '') = ''`,
    [cuentaId]
  );
}

export async function listarPasarelasCuenta(cuentaId: string, origen = ''): Promise<PasarelaPublica[]> {
  await asegurarFilas(cuentaId);
  await limpiarDatosDePrueba(cuentaId);
  const filas = await all<FilaPasarela>(
    `SELECT proveedor, modo, activo, "shopId", "publicKey", "secretCipher", "comisionPct", "cuentaBanco", "webhookToken", "llaveRsa"
     FROM pasarelas WHERE "cuentaId" = ? ORDER BY proveedor ASC`,
    [cuentaId]
  );
  const orden = new Map(PROVEEDORES.map((id, i) => [id, i]));
  return filas
    .filter((fila) => esProveedor(fila.proveedor))
    .map((fila) => aPublica(aConfig(fila), String(fila.webhookToken || ''), origen))
    .sort((a, b) => (orden.get(a.proveedor) ?? 0) - (orden.get(b.proveedor) ?? 0));
}

export async function guardarPasarelaCuenta(
  cuentaId: string,
  input: {
    proveedor: ProveedorPago;
    modo: ModoPasarela;
    activo: boolean;
    shopId: string;
    publicKey: string;
    secreto?: string;
    comisionPct: number;
    cuentaBanco: string;
    llaveRsa?: string;
  },
  origen = ''
): Promise<PasarelaPublica> {
  await asegurarFilas(cuentaId);
  await limpiarDatosDePrueba(cuentaId);
  const previa = await leerFila(cuentaId, input.proveedor);
  const secretoNuevo = String(input.secreto || '').trim();
  const cipher = secretoNuevo ? cifrar(secretoNuevo) : String(previa?.secretCipher || '');
  const comision = calcularLiquidacion(100, input.comisionPct).comisionPct;
  const llaveRsa = input.llaveRsa == null ? String(previa?.llaveRsa || '') : String(input.llaveRsa).trim();
  if (input.activo) {
    await run(`UPDATE pasarelas SET activo = 0 WHERE "cuentaId" = ?`, [cuentaId]);
  }
  await run(
    `UPDATE pasarelas
     SET modo = ?, activo = ?, "shopId" = ?, "publicKey" = ?, "secretCipher" = ?, "comisionPct" = ?, "cuentaBanco" = ?, "llaveRsa" = ?
     WHERE id = ? AND "cuentaId" = ?`,
    [
      input.modo,
      input.activo ? 1 : 0,
      input.shopId.trim(),
      input.publicKey.trim(),
      cipher,
      comision,
      input.cuentaBanco.trim(),
      llaveRsa,
      `${cuentaId}:${input.proveedor}`,
      cuentaId,
    ]
  );
  const fila = await leerFila(cuentaId, input.proveedor);
  if (!fila) throw new Error('No se encontró la pasarela');
  return aPublica(aConfig(fila), String(fila.webhookToken || ''), origen);
}

async function pasarelaActiva(cuentaId: string, tx: DbTx): Promise<ConfigPasarela> {
  await asegurarFilas(cuentaId, tx);
  const fila = await tx.get<FilaPasarela>(
    `SELECT proveedor, modo, activo, "shopId", "publicKey", "secretCipher", "comisionPct", "cuentaBanco", "webhookToken", "llaveRsa"
     FROM pasarelas WHERE "cuentaId" = ? AND activo = 1 LIMIT 1`,
    [cuentaId]
  );
  if (fila) return aConfig(fila);
  const manual = await leerFila(cuentaId, 'manual', tx);
  if (!manual) throw new Error('No hay pasarela configurada');
  return { ...aConfig(manual), activo: true, modo: 'manual' };
}

/** Misma transacción que la venta. Reintento de la misma venta no crea otro pago. */
export async function registrarPagoEnTx(
  tx: DbTx,
  input: { cuentaId: string; ventaId: string; montoBruto: number; createdAt: string }
) {
  const id = `pago-${input.ventaId}`;
  const previo = await tx.get<FilaPago>(
    `SELECT id, "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt"
     FROM pagos WHERE id = ? AND "cuentaId" = ?`,
    [id, input.cuentaId]
  );
  if (previo) {
    const pago = aPago(previo);
    return { ...pago, nombre: NOMBRES_PASARELA[pago.proveedor] };
  }
  const config = await pasarelaActiva(input.cuentaId, tx);
  if (config.proveedor !== 'manual' && config.modo !== 'manual') {
    throw new Error('Esta pasarela cobra con link o QR. No registres la tarjeta a mano.');
  }
  const adapter = adaptadorDe(config.proveedor);
  const intento = await adapter.createPaymentIntent(
    { ventaId: input.ventaId, montoBruto: input.montoBruto },
    config
  );
  await tx.run(
    `INSERT INTO pagos
      (id, "cuentaId", "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt", "updatedAt")
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       proveedor = EXCLUDED.proveedor,
       "referenciaExterna" = EXCLUDED."referenciaExterna",
       estado = EXCLUDED.estado,
       "montoBruto" = EXCLUDED."montoBruto",
       "comisionPct" = EXCLUDED."comisionPct",
       "comisionMonto" = EXCLUDED."comisionMonto",
       "montoNeto" = EXCLUDED."montoNeto",
       modo = EXCLUDED.modo,
       "updatedAt" = EXCLUDED."updatedAt"
     WHERE pagos."cuentaId" = EXCLUDED."cuentaId"`,
    [
      id,
      input.cuentaId,
      input.ventaId,
      intento.proveedor,
      intento.referenciaExterna,
      intento.estado,
      intento.montoBruto,
      intento.comisionPct,
      intento.comisionMonto,
      intento.montoNeto,
      intento.modo,
      input.createdAt,
      input.createdAt,
    ]
  );
  return {
    id,
    proveedor: intento.proveedor,
    nombre: adapter.nombre,
    referenciaExterna: intento.referenciaExterna,
    estado: intento.estado,
    montoBruto: intento.montoBruto,
    comisionPct: intento.comisionPct,
    comisionMonto: intento.comisionMonto,
    montoNeto: intento.montoNeto,
  };
}

export async function listarPagosCuenta(cuentaId: string): Promise<PagoVista[]> {
  const filas = await all<FilaPago>(
    `SELECT id, "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt"
     FROM pagos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC`,
    [cuentaId]
  );
  return filas.map(aPago);
}

export async function probarConexion(
  cuentaId: string,
  input: {
    proveedor: ProveedorPago;
    modo?: ModoPasarela;
    shopId?: string;
    publicKey?: string;
    secreto?: string;
  }
) {
  if (input.proveedor === 'manual') {
    throw new Error('El POS físico no tiene API. Guarda la comisión y cobra en el POS.');
  }
  await asegurarFilas(cuentaId);
  const fila = await leerFila(cuentaId, input.proveedor);
  if (!fila) throw new Error('Pasarela no encontrada');
  const base = aConfig(fila);
  const secreto = String(input.secreto || '').trim() || base.secreto || '';
  const config: ConfigPasarela = {
    ...base,
    modo: input.modo === 'sandbox' || input.modo === 'produccion' ? input.modo : base.modo,
    shopId: input.shopId == null ? base.shopId : String(input.shopId).trim(),
    publicKey: input.publicKey == null ? base.publicKey : String(input.publicKey).trim(),
    secreto,
    secretoConfigurado: Boolean(secreto),
  };
  const mensaje =
    input.proveedor === 'izipay' ? await mensajeConexionIzipay(config) : await mensajeConexionCulqi(config);
  return { ok: true, mensaje };
}

export async function aplicarWebhook(cuentaId: string, proveedorRaw: string, raw: string, firma: string) {
  if (!esProveedor(proveedorRaw)) throw new Error('Proveedor desconocido');
  const proveedor = proveedorRaw;
  await asegurarFilas(cuentaId);
  const fila = await leerFila(cuentaId, proveedor);
  if (!fila) throw new Error('Pasarela no encontrada');
  const config = aConfig(fila);
  let body: unknown = {};
  try {
    body = JSON.parse(raw);
  } catch {
    throw new Error('Webhook no es JSON');
  }
  if (body && typeof body === 'object' && (body as { probe?: boolean }).probe) {
    throw new Error('Un aviso de prueba no se registra en la caja.');
  }
  const evento = await adaptadorDe(proveedor).handleWebhook({ raw, firma, body }, config);
  const eventKey = `${cuentaId}:${proveedor}:${evento.eventId}`;

  try {
    return await transaction(async (tx) => {
      const ya = await tx.get<{ pagoId: string }>(
        `SELECT "pagoId" FROM pagos_eventos WHERE id = ? AND "cuentaId" = ?`,
        [eventKey, cuentaId]
      );
      if (ya) {
        const pago = await tx.get<FilaPago>(
          `SELECT id, "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt"
           FROM pagos WHERE id = ? AND "cuentaId" = ?`,
          [ya.pagoId, cuentaId]
        );
        return { ok: true, repetido: true, pagoId: ya.pagoId, pago: pago ? aPago(pago) : null, estado: pago?.estado };
      }

      const ahora = new Date().toISOString();
      const existente = await buscarPagoAviso(tx, cuentaId, proveedor, evento.referenciaExterna, evento.aliases || []);
      if (existente && evento.montoBruto != null && Math.abs(Number(evento.montoBruto) - Number(existente.montoBruto)) > 0.05) {
        throw new Error('El monto del aviso no coincide con el cobro.');
      }

      let pagoId = existente?.id || '';
      if (existente) {
        await tx.run(`UPDATE pagos SET estado = ?, "updatedAt" = ? WHERE id = ? AND "cuentaId" = ?`, [
          evento.estado,
          ahora,
          existente.id,
          cuentaId,
        ]);
        if (evento.estado === 'paid' || evento.estado === 'settled') {
          const { liquidarVentaEspera } = await import('@/lib/services/server/cobro');
          await liquidarVentaEspera(tx, cuentaId, existente.ventaId);
        }
        if (evento.estado === 'settled') {
          const { asentarLiquidacionTarjeta } = await import('@/lib/services/server/ledger');
          const neto = Number(existente.montoNeto || 0);
          await asentarLiquidacionTarjeta(tx, {
            cuentaId,
            usuario: 'pasarela',
            pagoId: existente.id,
            neto,
            createdAt: ahora,
          });
        }
        if (evento.estado === 'failed' && existente.ventaId) {
          await tx.run(
            `UPDATE ventas SET estado = 'ANULADA' WHERE id = ? AND "cuentaId" = ? AND upper(estado) = 'ESPERA_PAGO'`,
            [existente.ventaId, cuentaId]
          );
        }
      } else {
        const bruto = Number(evento.montoBruto ?? 0);
        const liquidacion = calcularLiquidacion(bruto, config.comisionPct);
        pagoId = `pago-wh-${proveedor}-${evento.eventId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
        await tx.run(
          `INSERT INTO pagos
            (id, "cuentaId", "ventaId", proveedor, "referenciaExterna", estado, "montoBruto", "comisionPct", "comisionMonto", "montoNeto", modo, "createdAt", "updatedAt")
           VALUES (?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            pagoId,
            cuentaId,
            proveedor,
            evento.referenciaExterna,
            evento.estado,
            liquidacion.montoBruto,
            liquidacion.comisionPct,
            liquidacion.comisionMonto,
            liquidacion.montoNeto,
            config.modo,
            ahora,
            ahora,
          ]
        );
      }

      await tx.run(
        `INSERT INTO pagos_eventos (id, "cuentaId", proveedor, "eventId", "pagoId", estado, "createdAt")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [eventKey, cuentaId, proveedor, evento.eventId, pagoId, evento.estado, ahora]
      );

      return { ok: true, repetido: false, pagoId, estado: evento.estado };
    });
  } catch (error) {
    const msg = String(error).toLowerCase();
    if (!msg.includes('duplicate') && !msg.includes('unique')) throw error;
    const ya = await get<{ pagoId: string }>(
      `SELECT "pagoId" FROM pagos_eventos WHERE id = ? AND "cuentaId" = ?`,
      [eventKey, cuentaId]
    );
    return { ok: true, repetido: true, pagoId: ya?.pagoId || '', estado: evento.estado };
  }
}

export async function resolverCuentaWebhook(proveedor: string, raw: string, token: string, sesionId: string) {
  if (!esProveedor(proveedor)) return '';
  if (token) {
    const porToken = await get<{ cuentaId: string }>(
      `SELECT "cuentaId" FROM pasarelas WHERE proveedor = ? AND "webhookToken" = ? LIMIT 1`,
      [proveedor, token]
    );
    if (porToken?.cuentaId) return porToken.cuentaId;
  }
  if (sesionId) return sesionId;
  let shopId = '';
  try {
    const body = JSON.parse(raw) as Record<string, unknown>;
    const merchant = body.merchant && typeof body.merchant === 'object' ? (body.merchant as Record<string, unknown>) : {};
    shopId = String(body.merchantCode || body.shopId || merchant.merchantCode || '').trim();
  } catch {
    shopId = '';
  }
  if (shopId) {
    const porComercio = await get<{ cuentaId: string }>(
      `SELECT "cuentaId" FROM pasarelas WHERE proveedor = ? AND "shopId" = ? LIMIT 1`,
      [proveedor, shopId]
    );
    if (porComercio?.cuentaId) return porComercio.cuentaId;
  }
  const activas = await all<{ cuentaId: string }>(
    `SELECT "cuentaId" FROM pasarelas WHERE proveedor = ? AND activo = 1`,
    [proveedor]
  );
  return activas.length === 1 ? activas[0].cuentaId : '';
}
