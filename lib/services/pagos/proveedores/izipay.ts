import { randomBytes } from 'crypto';
import { firmarBase64, firmaIgual, pedirJson, textoErrorProveedor } from '../http';
import {
  calcularLiquidacion,
  normalizarEstado,
  type ConfigPasarela,
  type EventoWebhook,
  type PaymentProviderAdapter,
  type WebhookEntrada,
} from '../contrato';

function host(config: ConfigPasarela) {
  return config.modo === 'produccion' ? 'https://api-pw.izipay.pe' : 'https://sandbox-api-pw.izipay.pe';
}

function referencia() {
  return `izipay_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
}

function exigir(config: ConfigPasarela) {
  if (config.modo === 'manual') return;
  if (!config.shopId.trim() || !config.publicKey.trim() || !config.secreto) {
    throw new Error('Faltan código de comercio, clave API o clave HASH de Izipay');
  }
}

function fechaLima() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const leer = (tipo: string) => partes.find((p) => p.type === tipo)?.value || '00';
  const ms = String(new Date().getMilliseconds()).padStart(3, '0');
  return `${leer('year')}-${leer('month')}-${leer('day')} ${leer('hour')}:${leer('minute')}:${leer('second')}.${ms}`;
}

async function pedirToken(config: ConfigPasarela, transactionId: string, orderNumber: string, amount: string) {
  exigir(config);
  const { status, ok, raw } = await pedirJson(`${host(config)}/security/v1/Token/Generate`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', transactionId },
    body: JSON.stringify({
      requestSource: 'ECOMMERCE',
      merchantCode: config.shopId.trim(),
      orderNumber,
      publicKey: config.publicKey.trim(),
      amount,
    }),
  });
  if (!ok) throw new Error(textoErrorProveedor(status, raw));
  let json: { code?: string; response?: { token?: string } } = {};
  try {
    json = JSON.parse(raw) as { code?: string; response?: { token?: string } };
  } catch {
    throw new Error('Izipay no devolvió JSON');
  }
  if (!json.response?.token && String(json.code || '') !== '00') {
    throw new Error(textoErrorProveedor(status, raw));
  }
  const token = String(json.response?.token || '').trim();
  if (!token && String(json.code || '') !== '00') {
    throw new Error(textoErrorProveedor(status, raw));
  }
  if (!token) throw new Error('Izipay no devolvió el token de la sesión');
  return token;
}

async function generarToken(config: ConfigPasarela) {
  const transactionId = `${Date.now()}`.slice(0, 15);
  await pedirToken(config, transactionId, transactionId.slice(0, 10), '1.00');
  const donde = config.modo === 'produccion' ? 'producción' : 'sandbox';
  return `Izipay aceptó el código de comercio y la clave API en ${donde}.`;
}

export type SesionIzipay = {
  transactionId: string;
  orderNumber: string;
  authorization: string;
  merchantCode: string;
  amount: string;
  keyRsa: string;
  modo: 'sandbox' | 'produccion';
  fecha: string;
};

/** Token de sesión real, con el monto del carrito, para abrir el formulario de Izipay. */
export async function crearSesionIzipay(config: ConfigPasarela, monto: number, orderNumber: string): Promise<SesionIzipay> {
  if (config.modo !== 'sandbox' && config.modo !== 'produccion') {
    throw new Error('Elige Sandbox o Producción para cobrar con Izipay.');
  }
  if (!config.llaveRsa.trim()) {
    throw new Error('Falta la clave pública RSA de Izipay. Está en el panel, en Desarrolladores.');
  }
  const transactionId = `${Date.now()}`.slice(0, 15);
  const amount = monto.toFixed(2);
  const authorization = await pedirToken(config, transactionId, orderNumber, amount);
  return {
    transactionId,
    orderNumber,
    authorization,
    merchantCode: config.shopId.trim(),
    amount,
    keyRsa: config.llaveRsa.trim(),
    modo: config.modo,
    fecha: fechaLima(),
  };
}

function leerMonto(valor: unknown) {
  if (valor == null || valor === '') return undefined;
  const n = Number(String(valor).replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

function eventoIzipay(input: WebhookEntrada, config: ConfigPasarela): EventoWebhook {
  const body = (input.body && typeof input.body === 'object' ? input.body : {}) as Record<string, unknown>;
  const payloadHttp = String(body.payloadHttp || '');
  const firma = String(body.signature || input.firma || '');
  if (!payloadHttp || !config.secreto) throw new Error('Izipay no envió payloadHttp o no hay clave HASH');
  const codeAviso = String(body.code || '');
  if (codeAviso !== '021' && codeAviso !== 'COMMUNICATION_ERROR') {
    const esperado = firmarBase64(config.secreto, payloadHttp);
    if (!firmaIgual(esperado, firma)) throw new Error('Firma del webhook inválida');
  }
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(payloadHttp) as Record<string, unknown>;
  } catch {
    throw new Error('payloadHttp de Izipay no es JSON');
  }
  const response = (payload.response && typeof payload.response === 'object' ? payload.response : {}) as Record<string, unknown>;
  const merchant = (response.merchant && typeof response.merchant === 'object' ? response.merchant : {}) as Record<string, unknown>;
  const comercio = String(merchant.merchantCode || payload.merchantCode || body.merchantCode || '');
  if (comercio && config.shopId.trim() && comercio !== config.shopId.trim()) {
    throw new Error('El código de comercio del aviso no coincide con el guardado');
  }
  const order = Array.isArray(response.order) ? (response.order[0] as Record<string, unknown>) : undefined;
  const code = String(payload.code || body.code || '');
  const transactionId = String(body.transactionId || payload.transactionId || order?.uniqueId || '').trim();
  if (!transactionId) throw new Error('El aviso de Izipay no trae transactionId');
  const estado = code === '00' ? 'paid' : code === '05' ? 'failed' : normalizarEstado(order?.stateMessage || code);
  return {
    eventId: transactionId,
    referenciaExterna: String(order?.orderNumber || transactionId),
    estado,
    montoBruto: leerMonto(order?.amount),
  };
}

export const adaptadorIzipay: PaymentProviderAdapter = {
  id: 'izipay',
  nombre: 'Izipay',
  async createPaymentIntent(input, config) {
    const liquidacion = calcularLiquidacion(input.montoBruto, config.comisionPct);
    if (config.modo === 'manual') {
      return { ...liquidacion, proveedor: 'izipay', referenciaExterna: referencia(), estado: 'paid', modo: 'manual' };
    }
    throw new Error('Izipay en Sandbox o Producción se cobra con link. No registres el pago a mano.');
  },
  async verifyPaymentStatus(_referencia, config) {
    if (config.modo === 'manual') return 'paid';
    await generarToken(config);
    return 'pending';
  },
  async handleWebhook(input, config) {
    return eventoIzipay(input, config);
  },
};

export async function mensajeConexionIzipay(config: ConfigPasarela) {
  if (config.modo !== 'sandbox' && config.modo !== 'produccion') {
    throw new Error('Elige Sandbox o Producción antes de probar Izipay.');
  }
  return generarToken(config);
}
