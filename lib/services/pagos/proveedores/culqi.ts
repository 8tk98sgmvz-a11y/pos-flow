import { randomBytes } from 'crypto';
import { pedirJson, textoErrorProveedor } from '../http';
import {
  calcularLiquidacion,
  credencialesListas,
  normalizarEstado,
  type ConfigPasarela,
  type EventoWebhook,
  type PaymentProviderAdapter,
} from '../contrato';

const API = 'https://api.culqi.com/v2';

function referencia() {
  return `culqi_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
}

function exigir(config: ConfigPasarela) {
  if (config.modo === 'manual') return;
  if (!credencialesListas(config) || !config.secreto) {
    throw new Error('Faltan la llave pública y la llave secreta de Culqi');
  }
  const secreto = config.secreto;
  const publica = config.publicKey.trim();
  if (config.modo === 'sandbox') {
    if (!secreto.startsWith('sk_test_')) throw new Error('En sandbox la llave secreta de Culqi empieza por sk_test_');
    if (publica && !publica.startsWith('pk_test_')) throw new Error('En sandbox la llave pública de Culqi empieza por pk_test_');
  }
  if (config.modo === 'produccion') {
    if (!secreto.startsWith('sk_live_')) throw new Error('En producción la llave secreta de Culqi empieza por sk_live_');
    if (publica && !publica.startsWith('pk_live_')) throw new Error('En producción la llave pública de Culqi empieza por pk_live_');
  }
}

async function culqi(config: ConfigPasarela, path: string) {
  if (!config.secreto) throw new Error('No hay llave secreta de Culqi');
  return pedirJson(`${API}${path}`, {
    headers: { Authorization: `Bearer ${config.secreto}`, 'Content-Type': 'application/json' },
  });
}

function estadoCargo(cargo: Record<string, unknown>) {
  const outcome = (cargo.outcome && typeof cargo.outcome === 'object' ? cargo.outcome : {}) as Record<string, unknown>;
  const tipo = String(outcome.type || cargo.outcome_type || '').toLowerCase();
  if (tipo.includes('venta_exitosa') || cargo.paid === true || outcome.code === 'AUTORIZADO') return 'paid' as const;
  if (tipo.includes('fraude') || tipo.includes('declin') || cargo.paid === false) return 'failed' as const;
  const devuelto = Number(cargo.amount_refunded || 0);
  const monto = Number(cargo.amount || 0);
  if (devuelto > 0 && monto > 0 && devuelto >= monto) return 'refunded' as const;
  return normalizarEstado(tipo);
}

export const adaptadorCulqi: PaymentProviderAdapter = {
  id: 'culqi',
  nombre: 'Culqi',
  async createPaymentIntent(input, config) {
    const liquidacion = calcularLiquidacion(input.montoBruto, config.comisionPct);
    if (config.modo === 'manual') {
      return { ...liquidacion, proveedor: 'culqi', referenciaExterna: referencia(), estado: 'paid', modo: 'manual' };
    }
    throw new Error('Culqi en Sandbox o Producción se cobra con link. No registres el pago a mano.');
  },
  async verifyPaymentStatus(referenciaCargo, config) {
    if (config.modo === 'manual') return 'paid';
    exigir(config);
    if (referenciaCargo && referenciaCargo.startsWith('chr_')) {
      const consulta = await culqi(config, `/charges/${encodeURIComponent(referenciaCargo)}`);
      if (!consulta.ok) throw new Error(textoErrorProveedor(consulta.status, consulta.raw));
      const cargo = JSON.parse(consulta.raw) as Record<string, unknown>;
      return estadoCargo(cargo);
    }
    const lista = await culqi(config, '/charges?limit=1');
    if (!lista.ok) throw new Error(textoErrorProveedor(lista.status, lista.raw));
    return 'pending';
  },
  async handleWebhook(input, config) {
    exigir(config);
    const body = (input.body && typeof input.body === 'object' ? input.body : {}) as Record<string, unknown>;
    const data = (body.data && typeof body.data === 'object' ? body.data : {}) as Record<string, unknown>;
    const eventId = String(body.id || '').trim();
    const chargeId = String(data.id || '').trim();
    if (!eventId || !chargeId) throw new Error('El aviso de Culqi no trae el evento o el cargo');
    const tipo = String(body.type || '');
    const consulta = await culqi(config, `/charges/${encodeURIComponent(chargeId)}`);
    if (!consulta.ok) throw new Error(textoErrorProveedor(consulta.status, consulta.raw));
    const cargo = JSON.parse(consulta.raw) as Record<string, unknown>;
    let estado = estadoCargo(cargo);
    if (tipo.includes('refund')) estado = 'refunded';
    if (tipo.includes('failed')) estado = 'failed';
    const centavos = Number(cargo.current_amount ?? cargo.amount ?? 0);
    const crudo = JSON.stringify(cargo);
    const marca = crudo.match(/POS ([a-f0-9]{12,32})/i);
    const meta = cargo.metadata && typeof cargo.metadata === 'object' ? (cargo.metadata as Record<string, unknown>) : {};
    const pagoMeta = String(meta.pago || '');
    const aliases = [marca?.[1], /^[a-f0-9]{12,32}$/i.test(pagoMeta) ? pagoMeta : ''].filter((v): v is string => Boolean(v));
    const evento: EventoWebhook = {
      eventId,
      referenciaExterna: chargeId,
      estado,
      montoBruto: Number.isFinite(centavos) ? centavos / 100 : undefined,
      aliases,
    };
    return evento;
  },
};

export async function crearLinkCulqi(config: ConfigPasarela, monto: number, concepto: string) {
  if (config.modo !== 'sandbox' && config.modo !== 'produccion') {
    throw new Error('Elige Sandbox o Producción para cobrar con Culqi.');
  }
  exigir(config);
  const centavos = Math.round(monto * 100);
  if (centavos < 600) throw new Error('CulqiLink cobra desde S/ 6.00.');
  const expira = Math.floor(Date.now() / 1000) + 30 * 60;
  const respuesta = await pedirJson('https://api.culqi.com/v2/links', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.secreto}`,
      'Content-Type': 'application/json',
      'x-culqi-product': 'link',
    },
    body: JSON.stringify({
      amount: centavos,
      currency_code: 'PEN',
      concept: concepto.slice(0, 80),
      limit_uses: 1,
      is_open_amount: false,
      payment_methods: ['tarjeta', 'yape', 'billetera'],
      expiration_date: expira,
      metadata: { pago: concepto.replace(/^POS /, '') },
    }),
  });
  if (!respuesta.ok) throw new Error(textoErrorProveedor(respuesta.status, respuesta.raw));
  let json: { id?: string; url?: string; code?: string } = {};
  try {
    json = JSON.parse(respuesta.raw) as { id?: string; url?: string; code?: string };
  } catch {
    throw new Error('Culqi no devolvió JSON');
  }
  const url = String(json.url || '').trim();
  const id = String(json.id || '').trim();
  if (!url || !id) throw new Error('Culqi no devolvió el link de pago');
  return { id, url, code: String(json.code || '') };
}

/** Busca en los cargos recientes uno que mencione el token del link y ya esté pagado. */
export async function cargoPagadoPorToken(config: ConfigPasarela, cobroToken: string, monto: number) {
  if (!cobroToken) return false;
  const lista = await culqi(config, '/charges?limit=10');
  if (!lista.ok) return false;
  let json: { data?: Record<string, unknown>[] } = {};
  try {
    json = JSON.parse(lista.raw) as { data?: Record<string, unknown>[] };
  } catch {
    return false;
  }
  const filas = Array.isArray(json.data) ? json.data : [];
  const centavos = Math.round(monto * 100);
  return filas.some((cargo) => {
    if (!JSON.stringify(cargo).includes(cobroToken)) return false;
    const amount = Number(cargo.amount || 0);
    if (Math.abs(amount - centavos) > 1) return false;
    return estadoCargo(cargo) === 'paid';
  });
}

export async function mensajeConexionCulqi(config: ConfigPasarela) {
  if (config.modo !== 'sandbox' && config.modo !== 'produccion') {
    throw new Error('Elige Sandbox o Producción antes de probar Culqi.');
  }
  await adaptadorCulqi.verifyPaymentStatus('probe', config);
  const donde = config.modo === 'produccion' ? 'producción' : 'sandbox';
  return `Culqi aceptó la llave secreta en ${donde}.`;
}
