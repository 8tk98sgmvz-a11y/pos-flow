import { createHash } from 'crypto';
import { all, transaction, type DbTx } from '@/lib/db';
import { leerNaturaleza } from '@/lib/flujo/naturaleza';
import { cuentaBancoDeCanal } from '@/lib/cuentas-banco';
import { diaNegocio, leerPartes, money } from '@/lib/money';

function idAsiento(cuentaId: string, referencia: string) {
  return `je-${createHash('sha1').update(`${cuentaId}\n${referencia}`).digest('hex')}`;
}

export const CUENTAS = {
  CAJA: '1010',
  BILLETERAS: '1020',
  BCP: '1021',
  BBVA: '1022',
  INTERBANK: '1023',
  PASARELA: '1030',
  BANCO: '1040',
  CXC: '1100',
  INVENTARIO: '1200',
  CXP: '2100',
  REGALO: '2200',
  CAPITAL: '3100',
  APORTES: '3110',
  RETIROS: '3200',
  VENTAS: '4100',
  OTROS: '4200',
  COSTO: '5100',
  GASTOS: '5200',
  FALTANTE: '5300',
  COMISIONES: '5400',
} as const;

export type Ambito = 'NEGOCIO' | 'PERSONAL' | 'PUENTE';

export type LineaAsiento = {
  cuenta: string;
  debe?: number;
  haber?: number;
};

export type AsientoInput = {
  cuentaId: string;
  fecha?: string;
  createdAt?: string;
  descripcion: string;
  referencia: string;
  usuario?: string;
  ambito?: Ambito;
  idempotencyKey?: string;
  transferGroupId?: string;
  rawTranscript?: string;
  lineas: LineaAsiento[];
};

type LineaNorm = { cuenta: string; debe: number; haber: number };

const ACTIVOS = new Set<string>([
  CUENTAS.CAJA,
  CUENTAS.BILLETERAS,
  CUENTAS.BCP,
  CUENTAS.BBVA,
  CUENTAS.INTERBANK,
  CUENTAS.PASARELA,
  CUENTAS.BANCO,
  CUENTAS.CXC,
  CUENTAS.INVENTARIO,
]);
const PASIVOS = new Set<string>([CUENTAS.CXP, CUENTAS.REGALO]);

function cents(n: number) {
  return Math.round((Number(n) || 0) * 100);
}

function fromCents(n: number) {
  return n / 100;
}

function cuentaDeCanal(canal?: string) {
  const c = String(canal || 'EFECTIVO').toUpperCase();
  if (c === 'TARJETA' || c === 'POR_LIQUIDAR') return CUENTAS.PASARELA;
  const banco = cuentaBancoDeCanal(c);
  if (banco === 'BCP') return CUENTAS.BCP;
  if (banco === 'BBVA') return CUENTAS.BBVA;
  if (banco === 'INTERBANK') return CUENTAS.INTERBANK;
  return CUENTAS.CAJA;
}

/** Yape y Plin ya están dentro de BCP y BBVA. BILLETERAS solo guarda un residual legado, una vez. */
function digitalLiquido(saldo: (cuenta: string) => { debe: number; haber: number }) {
  return money(
    netoDeudor(saldo(CUENTAS.BCP)) +
      netoDeudor(saldo(CUENTAS.BBVA)) +
      netoDeudor(saldo(CUENTAS.INTERBANK)) +
      netoDeudor(saldo(CUENTAS.BILLETERAS))
  );
}

function normalizarLineas(lineas: LineaAsiento[]): LineaNorm[] {
  const out: LineaNorm[] = [];
  for (const raw of lineas) {
    const debe = money(Number(raw.debe || 0));
    const haber = money(Number(raw.haber || 0));
    if (debe < 0 || haber < 0) throw new Error('El asiento no admite montos negativos');
    if (debe > 0 && haber > 0) throw new Error('Cada línea va al debe o al haber');
    if (debe === 0 && haber === 0) continue;
    const cuenta = String(raw.cuenta || '').trim();
    if (!cuenta) throw new Error('Falta la cuenta del asiento');
    out.push({ cuenta, debe, haber });
  }
  return out;
}

export function asientoCuadra(lineas: LineaAsiento[]) {
  const norm = normalizarLineas(lineas);
  const debe = norm.reduce((acc, l) => acc + cents(l.debe), 0);
  const haber = norm.reduce((acc, l) => acc + cents(l.haber), 0);
  return { debe: fromCents(debe), haber: fromCents(haber), ok: debe === haber && debe > 0 };
}

/** Libro inmutable: un asiento solo se inserta si debe = haber. */
export async function asentar(tx: DbTx, input: AsientoInput) {
  const referencia = String(input.referencia || '').trim();
  if (!referencia) throw new Error('El asiento necesita referencia');
  const idempotencyKey = String(input.idempotencyKey || '').trim();
  if (idempotencyKey) {
    const repetido = await tx.get<{ id: string }>(
      `SELECT id FROM journal_entries WHERE "cuentaId" = ? AND "idempotencyKey" = ?`,
      [input.cuentaId, idempotencyKey]
    );
    if (repetido) return repetido.id;
  }
  const ya = await tx.get<{ id: string }>(
    `SELECT id FROM journal_entries WHERE "cuentaId" = ? AND referencia = ?`,
    [input.cuentaId, referencia]
  );
  if (ya) return ya.id;

  const lineas = normalizarLineas(input.lineas);
  const debe = lineas.reduce((acc, l) => acc + cents(l.debe), 0);
  const haber = lineas.reduce((acc, l) => acc + cents(l.haber), 0);
  if (!lineas.length || debe !== haber) {
    throw new Error('El asiento no cuadra: el debe tiene que ser igual al haber');
  }

  const createdAt = input.createdAt || new Date().toISOString();
  const fecha = input.fecha || diaNegocio(createdAt);
  const id = idAsiento(input.cuentaId, referencia);
  await tx.run(
    `INSERT INTO journal_entries (id, fecha, descripcion, referencia, usuario, "createdAt", ambito, "cuentaId", "idempotencyKey", "transferGroupId", "rawTranscript")
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO NOTHING`,
    [
      id,
      fecha,
      String(input.descripcion || '').slice(0, 240),
      referencia,
      String(input.usuario || 'tienda').slice(0, 80),
      createdAt,
      input.ambito === 'PERSONAL' ? 'PERSONAL' : input.ambito === 'PUENTE' ? 'PUENTE' : 'NEGOCIO',
      input.cuentaId,
      idempotencyKey,
      String(input.transferGroupId || '').trim(),
      String(input.rawTranscript || '').slice(0, 500),
    ]
  );
  const guardado = await tx.get<{ id: string }>(
    `SELECT id FROM journal_entries WHERE "cuentaId" = ? AND referencia = ?`,
    [input.cuentaId, referencia]
  );
  if (!guardado) {
    throw new Error('No se pudo guardar el asiento');
  }
  const yaLineas = await tx.get<{ n?: number }>(
    `SELECT COUNT(*) AS n FROM journal_lines WHERE entry_id = ? AND "cuentaId" = ?`,
    [guardado.id, input.cuentaId]
  );
  if (Number(yaLineas?.n || 0) > 0) return guardado.id;
  for (let i = 0; i < lineas.length; i += 1) {
    const linea = lineas[i];
    await tx.run(
      `INSERT INTO journal_lines (id, entry_id, cuenta, debe, haber, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [`${guardado.id}-l${i}`, guardado.id, linea.cuenta, linea.debe, linea.haber, input.cuentaId]
    );
  }
  return guardado.id;
}

async function revertirUnAsiento(
  tx: DbTx,
  cuentaId: string,
  referencia: string,
  usuario: string,
  motivo: string,
  cuando?: { fecha?: string; createdAt?: string }
) {
  const original = await tx.get<{
    id: string;
    descripcion: string;
    ambito: string;
    fecha: string;
    transferGroupId?: string;
    rawTranscript?: string;
  }>(
    `SELECT id, descripcion, ambito, fecha, "transferGroupId", "rawTranscript" FROM journal_entries WHERE "cuentaId" = ? AND referencia = ?`,
    [cuentaId, referencia]
  );
  if (!original) return null;
  const lineas = await tx.all<{ cuenta: string; debe: number; haber: number }>(
    `SELECT cuenta, debe, haber FROM journal_lines WHERE entry_id = ? AND "cuentaId" = ?`,
    [original.id, cuentaId]
  );
  const ambito =
    original.ambito === 'PERSONAL' ? 'PERSONAL' : original.ambito === 'PUENTE' ? 'PUENTE' : 'NEGOCIO';
  return asentar(tx, {
    cuentaId,
    fecha: cuando?.fecha || diaNegocio(cuando?.createdAt),
    createdAt: cuando?.createdAt,
    descripcion: motivo || `Reverso · ${original.descripcion}`,
    referencia: `${referencia}:reverso`,
    usuario,
    ambito,
    transferGroupId: String(original.transferGroupId || ''),
    rawTranscript: String(original.rawTranscript || ''),
    lineas: lineas.map((l) => ({ cuenta: l.cuenta, debe: Number(l.haber || 0), haber: Number(l.debe || 0) })),
  });
}

/** Contra-asiento. Si el asiento pertenece a una transferencia, revierte el grupo completo. Nunca borra. */
export async function revertirAsiento(
  tx: DbTx,
  cuentaId: string,
  referencia: string,
  usuario: string,
  motivo: string,
  cuando?: { fecha?: string; createdAt?: string }
) {
  const original = await tx.get<{ transferGroupId?: string }>(
    `SELECT "transferGroupId" FROM journal_entries WHERE "cuentaId" = ? AND referencia = ?`,
    [cuentaId, referencia]
  );
  if (!original) return null;
  const grupo = String(original.transferGroupId || '').trim();
  if (grupo) {
    return revertirGrupoTransferencia(tx, cuentaId, grupo, usuario, motivo);
  }
  return revertirUnAsiento(tx, cuentaId, referencia, usuario, motivo, cuando);
}

export type CuentaTransferLibro = 'EFECTIVO' | 'BCP' | 'BBVA' | 'INTERBANK' | 'POR_LIQUIDAR';

export function cuentaLedgerDeTransfer(id: string) {
  const c = String(id || '').toUpperCase();
  if (c === 'BCP' || c === 'YAPE') return CUENTAS.BCP;
  if (c === 'BBVA' || c === 'PLIN') return CUENTAS.BBVA;
  if (c === 'INTERBANK') return CUENTAS.INTERBANK;
  if (c === 'POR_LIQUIDAR' || c === 'TARJETA') return CUENTAS.PASARELA;
  return CUENTAS.CAJA;
}

export function canalDeTransfer(id: string) {
  const c = String(id || '').toUpperCase();
  if (c === 'BCP' || c === 'BBVA' || c === 'INTERBANK' || c === 'POR_LIQUIDAR') return c;
  return 'EFECTIVO';
}

async function sumasGrupo(tx: DbTx, cuentaId: string, transferGroupId: string) {
  const fila = await tx.get<{ debe?: number; haber?: number }>(
    `SELECT COALESCE(SUM(l.debe), 0) AS debe, COALESCE(SUM(l.haber), 0) AS haber
     FROM journal_lines l
     JOIN journal_entries e ON e.id = l.entry_id AND e."cuentaId" = l."cuentaId"
     WHERE e."cuentaId" = ? AND e."transferGroupId" = ?`,
    [cuentaId, transferGroupId]
  );
  return { debe: cents(Number(fila?.debe || 0)), haber: cents(Number(fila?.haber || 0)) };
}

/** Transferencia atómica: destino al debe, origen al haber, comisión opcional. */
export async function asentarTransferencia(
  tx: DbTx,
  input: {
    cuentaId: string;
    usuario: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    feeAmount?: number;
    scope?: Ambito;
    idempotencyKey: string;
    transferGroupId: string;
    createdAt?: string;
    descripcion?: string;
    rawTranscript?: string;
  }
) {
  const fromAccountId = canalDeTransfer(input.fromAccountId);
  const toAccountId = canalDeTransfer(input.toAccountId);
  if (fromAccountId === toAccountId) throw new Error('Origen y destino tienen que ser distintos');
  const amount = money(Number(input.amount || 0));
  const fee = money(Number(input.feeAmount || 0));
  if (amount <= 0) throw new Error('Monto inválido');
  if (fee < 0) throw new Error('Comisión inválida');
  const idempotencyKey = String(input.idempotencyKey || '').trim();
  const transferGroupId = String(input.transferGroupId || '').trim();
  if (!idempotencyKey || !transferGroupId) throw new Error('Falta la llave de la transferencia');

  const ya = await tx.get<{ id: string; transferGroupId?: string }>(
    `SELECT id, "transferGroupId" FROM journal_entries WHERE "cuentaId" = ? AND "idempotencyKey" = ?`,
    [input.cuentaId, idempotencyKey]
  );
  if (ya) return { id: ya.id, transferGroupId: String(ya.transferGroupId || transferGroupId), repetido: true };

  const origen = cuentaLedgerDeTransfer(fromAccountId);
  const destino = cuentaLedgerDeTransfer(toAccountId);
  const ambito: Ambito = input.scope === 'PERSONAL' ? 'PERSONAL' : input.scope === 'NEGOCIO' ? 'NEGOCIO' : 'PUENTE';
  const createdAt = input.createdAt || new Date().toISOString();
  const descripcion = String(input.descripcion || `Transferencia ${fromAccountId} a ${toAccountId}`).slice(0, 240);

  const lineas: LineaAsiento[] = [
    { cuenta: destino, debe: amount },
    { cuenta: origen, haber: money(amount + fee) },
  ];
  if (fee > 0) lineas.push({ cuenta: CUENTAS.COMISIONES, debe: fee });

  const id = await asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt,
    descripcion,
    referencia: `transfer:${transferGroupId}:puente`,
    usuario: input.usuario,
    ambito,
    idempotencyKey,
    transferGroupId,
    rawTranscript: input.rawTranscript,
    lineas,
  });

  const sumas = await sumasGrupo(tx, input.cuentaId, transferGroupId);
  if (!sumas.debe || sumas.debe !== sumas.haber) {
    throw new Error('La transferencia no cuadra: el debe tiene que ser igual al haber');
  }
  return { id, transferGroupId, repetido: false };
}

export async function revertirGrupoTransferencia(
  tx: DbTx,
  cuentaId: string,
  transferGroupId: string,
  usuario: string,
  motivo: string
) {
  const grupo = String(transferGroupId || '').trim();
  if (!grupo) throw new Error('Falta el grupo de la transferencia');
  const filas = await tx.all<{ referencia: string }>(
    `SELECT referencia FROM journal_entries
     WHERE "cuentaId" = ? AND "transferGroupId" = ? AND referencia NOT LIKE '%:reverso'
     ORDER BY referencia ASC`,
    [cuentaId, grupo]
  );
  if (!filas.length) return null;
  for (const fila of filas) {
    await revertirUnAsiento(tx, cuentaId, fila.referencia, usuario, motivo);
  }
  const sumas = await sumasGrupo(tx, cuentaId, grupo);
  if (sumas.debe !== sumas.haber) {
    throw new Error('El reverso de la transferencia no cuadra');
  }
  return grupo;
}

type VentaLibro = {
  id: string;
  createdAt?: string;
  montoTotal?: number;
  costoTotal?: number;
  canal?: string;
  descripcion?: string;
  estado?: string;
  partes?: string;
};

export async function asentarVenta(
  tx: DbTx,
  input: {
    cuentaId: string;
    usuario: string;
    venta: VentaLibro;
    tarjetaRegalo?: boolean;
    reversoEnFechaOriginal?: boolean;
  }
) {
  const venta = input.venta;
  const estado = String(venta.estado || '').toUpperCase();
  if (estado === 'ESPERA_PAGO') return null;
  const monto = money(Number(venta.montoTotal || 0));
  const costo = money(Number(venta.costoTotal || 0));
  if (monto === 0 && costo === 0) return null;

  const canal = String(venta.canal || 'EFECTIVO').toUpperCase();
  const fiado = canal === 'FIADO';
  const lineas: LineaAsiento[] = [];
  const signo = monto < 0 || costo < 0 ? -1 : 1;
  const absMonto = money(Math.abs(monto));
  const absCosto = money(Math.abs(costo));

  if (absMonto > 0) {
    if (fiado) {
      lineas.push({ cuenta: CUENTAS.CXC, debe: absMonto });
      lineas.push({ cuenta: CUENTAS.VENTAS, haber: absMonto });
    } else if (input.tarjetaRegalo) {
      lineas.push({ cuenta: CUENTAS.REGALO, debe: absMonto });
      lineas.push({ cuenta: CUENTAS.VENTAS, haber: absMonto });
    } else {
      const partes = leerPartes(venta.partes, canal === 'MIXTO' ? 'EFECTIVO' : canal, absMonto);
      let tarjeta = 0;
      for (const parte of partes) {
        const cuenta = cuentaDeCanal(parte.canal);
        lineas.push({ cuenta, debe: parte.monto });
        if (parte.canal === 'TARJETA') tarjeta = money(tarjeta + parte.monto);
      }
      lineas.push({ cuenta: CUENTAS.VENTAS, haber: absMonto });
      if (tarjeta > 0) {
        const pago = await tx.get<{ comisionMonto?: number; montoNeto?: number; montoBruto?: number }>(
          `SELECT "comisionMonto", "montoNeto", "montoBruto" FROM pagos
           WHERE "ventaId" = ? AND "cuentaId" = ? AND estado NOT IN ('failed', 'refunded')
           ORDER BY "createdAt" DESC LIMIT 1`,
          [venta.id, input.cuentaId]
        );
        const comision = money(Number(pago?.comisionMonto || 0));
        if (comision > 0 && comision < tarjeta) {
          lineas.push({ cuenta: CUENTAS.COMISIONES, debe: comision });
          lineas.push({ cuenta: CUENTAS.PASARELA, haber: comision });
        }
      }
    }
  }

  if (absCosto > 0) {
    lineas.push({ cuenta: CUENTAS.COSTO, debe: absCosto });
    lineas.push({ cuenta: CUENTAS.INVENTARIO, haber: absCosto });
  }

  const finales =
    signo < 0
      ? lineas.map((l) => ({ cuenta: l.cuenta, debe: l.haber, haber: l.debe }))
      : lineas;

  const posted = await asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: venta.createdAt,
    descripcion: fiado
      ? `Fiado ${venta.id}`
      : `${estado === 'DEVOLUCION' || monto < 0 ? 'Devolución' : 'Venta'} ${venta.id}`,
    referencia: `venta:${venta.id}`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: finales,
  });

  if (estado === 'ANULADA') {
    await revertirAsiento(
      tx,
      input.cuentaId,
      `venta:${venta.id}`,
      input.usuario,
      `Anulación ${venta.id}`,
      input.reversoEnFechaOriginal
        ? { fecha: diaNegocio(venta.createdAt), createdAt: venta.createdAt }
        : undefined
    );
  }
  return posted;
}

export async function asentarVentaPorId(
  tx: DbTx,
  cuentaId: string,
  ventaId: string,
  usuario: string,
  tarjetaRegalo = false
) {
  const venta = await tx.get<VentaLibro>(
    `SELECT id, "createdAt", "montoTotal", "costoTotal", canal, descripcion, estado, partes
     FROM ventas WHERE id = ? AND "cuentaId" = ?`,
    [ventaId, cuentaId]
  );
  if (!venta) return null;
  return asentarVenta(tx, { cuentaId, usuario, venta, tarjetaRegalo });
}

export async function asentarCaja(
  tx: DbTx,
  input: {
    cuentaId: string;
    usuario: string;
    tipo: 'gasto' | 'ingreso';
    id: string;
    descripcion: string;
    monto: number;
    canal: string;
    createdAt: string;
    ambito?: Ambito;
    rawTranscript?: string;
  }
) {
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) return null;
  if (String(input.descripcion || '').includes('#xfer:')) return null;
  const naturaleza = leerNaturaleza(input.descripcion);
  const activo = cuentaDeCanal(input.canal);
  const referencia = `caja:${input.tipo}:${input.id}`;
  const personal = input.ambito === 'PERSONAL';
  if (input.tipo === 'ingreso' || naturaleza === 'aporte') {
    return asentar(tx, {
      cuentaId: input.cuentaId,
      createdAt: input.createdAt,
      descripcion: `Aporte · ${input.descripcion}`.slice(0, 240),
      referencia,
      usuario: input.usuario,
      ambito: 'PERSONAL',
      rawTranscript: input.rawTranscript,
      lineas: [
        { cuenta: activo, debe: monto },
        { cuenta: CUENTAS.APORTES, haber: monto },
      ],
    });
  }
  if (naturaleza === 'retiro') {
    return asentar(tx, {
      cuentaId: input.cuentaId,
      createdAt: input.createdAt,
      descripcion: `Retiro · ${input.descripcion}`.slice(0, 240),
      referencia,
      usuario: input.usuario,
      ambito: 'PERSONAL',
      rawTranscript: input.rawTranscript,
      lineas: [
        { cuenta: CUENTAS.RETIROS, debe: monto },
        { cuenta: activo, haber: monto },
      ],
    });
  }
  if (personal) {
    return asentar(tx, {
      cuentaId: input.cuentaId,
      createdAt: input.createdAt,
      descripcion: `Salida · ${input.descripcion}`.slice(0, 240),
      referencia,
      usuario: input.usuario,
      ambito: 'PERSONAL',
      rawTranscript: input.rawTranscript,
      lineas: [
        { cuenta: CUENTAS.RETIROS, debe: monto },
        { cuenta: activo, haber: monto },
      ],
    });
  }
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Gasto · ${input.descripcion}`.slice(0, 240),
    referencia,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    rawTranscript: input.rawTranscript,
    lineas: [
      { cuenta: CUENTAS.GASTOS, debe: monto },
      { cuenta: activo, haber: monto },
    ],
  });
}

export async function asentarArqueo(
  tx: DbTx,
  input: {
    cuentaId: string;
    usuario: string;
    id: string;
    createdAt: string;
    diferencia: number;
    motivo?: string;
  }
) {
  const diferencia = money(Number(input.diferencia || 0));
  if (diferencia === 0) return null;
  const monto = money(Math.abs(diferencia));
  const motivo = String(input.motivo || '').trim();
  if (diferencia > 0) {
    return asentar(tx, {
      cuentaId: input.cuentaId,
      createdAt: input.createdAt,
      descripcion: `Arqueo sobrante${motivo ? ` · ${motivo}` : ''}`,
      referencia: `arqueo:${input.id}`,
      usuario: input.usuario,
      ambito: 'NEGOCIO',
      lineas: [
        { cuenta: CUENTAS.CAJA, debe: monto },
        { cuenta: CUENTAS.OTROS, haber: monto },
      ],
    });
  }
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Arqueo faltante${motivo ? ` · ${motivo}` : ''}`,
    referencia: `arqueo:${input.id}`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: CUENTAS.FALTANTE, debe: monto },
      { cuenta: CUENTAS.CAJA, haber: monto },
    ],
  });
}

export async function asentarCobroFiado(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; cxcId: string; monto: number; createdAt?: string; canal?: string }
) {
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Cobro de fiado ${input.cxcId}`,
    referencia: `cxc:${input.cxcId}:cobro`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: cuentaDeCanal(input.canal), debe: monto },
      { cuenta: CUENTAS.CXC, haber: monto },
    ],
  });
}

export async function asentarCxcSuelta(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; id: string; monto: number; createdAt: string; ventaId?: string | null }
) {
  if (input.ventaId) return null;
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Cuenta por cobrar ${input.id}`,
    referencia: `cxc:${input.id}`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: CUENTAS.CXC, debe: monto },
      { cuenta: CUENTAS.VENTAS, haber: monto },
    ],
  });
}

export async function asentarCxp(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; id: string; monto: number; createdAt: string }
) {
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Cuenta por pagar ${input.id}`,
    referencia: `cxp:${input.id}`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: CUENTAS.GASTOS, debe: monto },
      { cuenta: CUENTAS.CXP, haber: monto },
    ],
  });
}

export async function asentarPagoCxp(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; id: string; monto: number; canal?: string }
) {
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    descripcion: `Pago a proveedor ${input.id}`,
    referencia: `cxp:${input.id}:pago`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: CUENTAS.CXP, debe: monto },
      { cuenta: cuentaDeCanal(input.canal), haber: monto },
    ],
  });
}

export async function asentarLiquidacionTarjeta(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; pagoId: string; neto: number; createdAt?: string }
) {
  const neto = money(Number(input.neto || 0));
  if (neto <= 0) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Liquidación pasarela ${input.pagoId}`,
    referencia: `pago:${input.pagoId}:liquidacion`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas: [
      { cuenta: CUENTAS.BANCO, debe: neto },
      { cuenta: CUENTAS.PASARELA, haber: neto },
    ],
  });
}

export async function asentarAjusteFiado(
  tx: DbTx,
  input: { cuentaId: string; usuario: string; devolucionId: string; neto: number; costo: number; createdAt: string }
) {
  const neto = money(Number(input.neto || 0));
  const costo = money(Number(input.costo || 0));
  const lineas: LineaAsiento[] = [];
  if (neto > 0) {
    lineas.push({ cuenta: CUENTAS.CXC, debe: neto });
    lineas.push({ cuenta: CUENTAS.VENTAS, haber: neto });
  } else if (neto < 0) {
    lineas.push({ cuenta: CUENTAS.VENTAS, debe: money(-neto) });
    lineas.push({ cuenta: CUENTAS.CXC, haber: money(-neto) });
  }
  if (costo > 0) {
    lineas.push({ cuenta: CUENTAS.COSTO, debe: costo });
    lineas.push({ cuenta: CUENTAS.INVENTARIO, haber: costo });
  } else if (costo < 0) {
    lineas.push({ cuenta: CUENTAS.INVENTARIO, debe: money(-costo) });
    lineas.push({ cuenta: CUENTAS.COSTO, haber: money(-costo) });
  }
  if (!lineas.length) return null;
  return asentar(tx, {
    cuentaId: input.cuentaId,
    createdAt: input.createdAt,
    descripcion: `Ajuste de fiado ${input.devolucionId}`,
    referencia: `devolucion:${input.devolucionId}`,
    usuario: input.usuario,
    ambito: 'NEGOCIO',
    lineas,
  });
}

async function saldosPorCuenta(cuentaId: string, desde?: string, hasta?: string) {
  const params: unknown[] = [cuentaId];
  let rango = '';
  if (desde) {
    rango += ' AND e.fecha >= ?';
    params.push(desde);
  }
  if (hasta) {
    rango += ' AND e.fecha <= ?';
    params.push(hasta);
  }
  const filas = await all<{ cuenta: string; debe?: number; haber?: number }>(
    `SELECT l.cuenta, COALESCE(SUM(l.debe), 0) AS debe, COALESCE(SUM(l.haber), 0) AS haber
     FROM journal_lines l
     JOIN journal_entries e ON e.id = l.entry_id AND e."cuentaId" = l."cuentaId"
     WHERE l."cuentaId" = ?${rango}
     GROUP BY l.cuenta`,
    params
  );
  const mapa = new Map(
    filas.map((f) => [f.cuenta, { debe: money(Number(f.debe || 0)), haber: money(Number(f.haber || 0)) }])
  );
  return (cuenta: string) => mapa.get(cuenta) || { debe: 0, haber: 0 };
}

async function saldoCuenta(cuentaId: string, cuenta: string, desde?: string, hasta?: string) {
  const saldo = await saldosPorCuenta(cuentaId, desde, hasta);
  return saldo(cuenta);
}

function netoDeudor(s: { debe: number; haber: number }) {
  return money(s.debe - s.haber);
}
function netoAcreedor(s: { debe: number; haber: number }) {
  return money(s.haber - s.debe);
}

export async function efectivoDelDiaLedger(cuentaId: string, dia = diaNegocio()) {
  await asegurarLibros(cuentaId);
  const caja = await saldoCuenta(cuentaId, CUENTAS.CAJA, dia, dia);
  return netoDeudor(caja);
}

/** Saldo actual del cajón. El arqueo cuadra contra este número, no contra el flujo de hoy. */
export async function efectivoCajaLedger(cuentaId: string) {
  await asegurarLibros(cuentaId);
  const caja = await saldoCuenta(cuentaId, CUENTAS.CAJA);
  return netoDeudor(caja);
}

export async function cifrasPeriodo(cuentaId: string, desde?: string, hasta?: string) {
  const saldo = await saldosPorCuenta(cuentaId, desde, hasta);
  const caja = netoDeudor(saldo(CUENTAS.CAJA));
  const billeteras = digitalLiquido(saldo);
  const pasarela = netoDeudor(saldo(CUENTAS.PASARELA));
  const banco = netoDeudor(saldo(CUENTAS.BANCO));
  const cxc = netoDeudor(saldo(CUENTAS.CXC));
  const ventas = netoAcreedor(saldo(CUENTAS.VENTAS));
  const costo = netoDeudor(saldo(CUENTAS.COSTO));
  const gastos = netoDeudor(saldo(CUENTAS.GASTOS));
  const faltante = netoDeudor(saldo(CUENTAS.FALTANTE));
  const comisiones = netoDeudor(saldo(CUENTAS.COMISIONES));
  const otros = netoAcreedor(saldo(CUENTAS.OTROS));
  const retiros = netoDeudor(saldo(CUENTAS.RETIROS));
  const fiadoVentas = await all<{ n?: number; monto?: number }>(
    `SELECT COUNT(*) AS n, COALESCE(SUM(l.debe), 0) AS monto
     FROM journal_lines l
     JOIN journal_entries e ON e.id = l.entry_id AND e."cuentaId" = l."cuentaId"
     WHERE l."cuentaId" = ? AND l.cuenta = ? AND e.referencia LIKE 'venta:%'
       AND e.referencia NOT LIKE '%:reverso'
       ${desde ? 'AND e.fecha >= ?' : ''} ${hasta ? 'AND e.fecha <= ?' : ''}`,
    [cuentaId, CUENTAS.CXC, ...(desde ? [desde] : []), ...(hasta ? [hasta] : [])]
  );
  const cobradas = await all<{ n?: number }>(
    `SELECT COUNT(*) AS n FROM journal_entries
     WHERE "cuentaId" = ? AND referencia LIKE 'venta:%' AND referencia NOT LIKE '%:reverso'
       AND descripcion NOT LIKE 'Fiado %'
       ${desde ? 'AND fecha >= ?' : ''} ${hasta ? 'AND fecha <= ?' : ''}`,
    [cuentaId, ...(desde ? [desde] : []), ...(hasta ? [hasta] : [])]
  );
  const gastosOp = money(gastos + faltante + comisiones);
  const utilidadBruta = money(ventas - costo);
  const utilidadNeta = money(utilidadBruta + otros - gastosOp);
  return {
    efectivo: caja,
    billeteras,
    porLiquidar: pasarela,
    banco,
    fiados: money(Number(fiadoVentas[0]?.monto || 0)),
    fiadosN: Number(fiadoVentas[0]?.n || 0),
    cxc,
    ventas,
    ventasCobradas: money(ventas - money(Number(fiadoVentas[0]?.monto || 0))),
    costo,
    gastos: gastosOp,
    utilidadBruta,
    utilidadNeta,
    comisiones,
    aportes: netoAcreedor(saldo(CUENTAS.APORTES)),
    retiros,
    cobradasN: Number(cobradas[0]?.n || 0),
  };
}

export async function leerLibro(cuentaId: string, desde?: string, hasta?: string) {
  await asegurarLibros(cuentaId);
  const filas = await all<{ cuenta: string; debe?: number; haber?: number }>(
    `SELECT l.cuenta, COALESCE(SUM(l.debe), 0) AS debe, COALESCE(SUM(l.haber), 0) AS haber
     FROM journal_lines l
     JOIN journal_entries e ON e.id = l.entry_id AND e."cuentaId" = l."cuentaId"
     WHERE l."cuentaId" = ?
     GROUP BY l.cuenta`,
    [cuentaId]
  );
  const mapa = new Map(filas.map((f) => [f.cuenta, { debe: money(Number(f.debe || 0)), haber: money(Number(f.haber || 0)) }]));
  const saldo = (cuenta: string) => mapa.get(cuenta) || { debe: 0, haber: 0 };

  let activo = 0;
  let pasivo = 0;
  for (const cuenta of ACTIVOS) activo = money(activo + netoDeudor(saldo(cuenta)));
  for (const cuenta of PASIVOS) pasivo = money(pasivo + netoAcreedor(saldo(cuenta)));

  const capital = money(netoAcreedor(saldo(CUENTAS.CAPITAL)) + netoAcreedor(saldo(CUENTAS.APORTES)));
  const retiros = netoDeudor(saldo(CUENTAS.RETIROS));
  const ventas = netoAcreedor(saldo(CUENTAS.VENTAS));
  const otros = netoAcreedor(saldo(CUENTAS.OTROS));
  const costo = netoDeudor(saldo(CUENTAS.COSTO));
  const gastos = netoDeudor(saldo(CUENTAS.GASTOS));
  const faltante = netoDeudor(saldo(CUENTAS.FALTANTE));
  const comisiones = netoDeudor(saldo(CUENTAS.COMISIONES));
  const utilidad = money(ventas + otros - costo - gastos - faltante - comisiones);
  const patrimonio = money(capital - retiros + utilidad);
  const diferencia = money(activo - pasivo - patrimonio);

  const [periodo, resultados, cxcAbiertas] = await Promise.all([
    cifrasPeriodo(cuentaId, desde, hasta),
    desde || hasta ? cifrasPeriodo(cuentaId) : Promise.resolve(null),
    all<{ n?: number; monto?: number }>(
      `SELECT COUNT(*) AS n, COALESCE(SUM(monto), 0) AS monto
       FROM cuentas_por_cobrar WHERE "cuentaId" = ? AND estado = 'ABIERTA'`,
      [cuentaId]
    ),
  ]);
  const resultadosLibro = resultados || periodo;
  const flujoCaja = money(
    netoDeudor(saldo(CUENTAS.CAJA)) + netoDeudor(saldo(CUENTAS.BANCO)) + digitalLiquido(saldo)
  );

  const ultimo = await all<{
    id: string;
    fecha: string;
    descripcion: string;
    referencia: string;
    debe?: number;
    haber?: number;
  }>(
    `SELECT e.id, e.fecha, e.descripcion, e.referencia,
            COALESCE(SUM(l.debe), 0) AS debe, COALESCE(SUM(l.haber), 0) AS haber
     FROM journal_entries e
     JOIN journal_lines l ON l.entry_id = e.id AND l."cuentaId" = e."cuentaId"
     WHERE e."cuentaId" = ?
     GROUP BY e.id, e.fecha, e.descripcion, e.referencia, e."createdAt"
     ORDER BY e."createdAt" DESC
     LIMIT 1`,
    [cuentaId]
  );

  const asiento = ultimo[0]
    ? {
        id: ultimo[0].id,
        fecha: ultimo[0].fecha,
        descripcion: ultimo[0].descripcion,
        referencia: ultimo[0].referencia,
        debe: money(Number(ultimo[0].debe || 0)),
        haber: money(Number(ultimo[0].haber || 0)),
        balanceado: cents(Number(ultimo[0].debe || 0)) === cents(Number(ultimo[0].haber || 0)),
      }
    : null;

  return {
    cuadre: { activo, pasivo, patrimonio, diferencia },
    resultados: {
      ventas: resultadosLibro.ventas,
      costo: resultadosLibro.costo,
      utilidadBruta: resultadosLibro.utilidadBruta,
      gastos: resultadosLibro.gastos,
      utilidadNeta: resultadosLibro.utilidadNeta,
      otros: netoAcreedor(saldo(CUENTAS.OTROS)),
    },
    personal: {
      aportes: netoAcreedor(saldo(CUENTAS.APORTES)),
      retiros: netoDeudor(saldo(CUENTAS.RETIROS)),
    },
    flujo: {
      efectivo: netoDeudor(saldo(CUENTAS.CAJA)),
      billeteras: digitalLiquido(saldo),
      banco: netoDeudor(saldo(CUENTAS.BANCO)),
      porLiquidar: netoDeudor(saldo(CUENTAS.PASARELA)),
      neto: flujoCaja,
    },
    periodo,
    tarjetas: {
      efectivo: netoDeudor(saldo(CUENTAS.CAJA)),
      billeteras: digitalLiquido(saldo),
      porLiquidar: netoDeudor(saldo(CUENTAS.PASARELA)),
      comisiones: netoDeudor(saldo(CUENTAS.COMISIONES)),
      fiados: money(Number(cxcAbiertas[0]?.monto || 0)),
      fiadosN: Number(cxcAbiertas[0]?.n || 0),
      cobradas: resultadosLibro.cobradasN,
    },
    saldos: {
      inventario: netoDeudor(saldo(CUENTAS.INVENTARIO)),
      cxc: netoDeudor(saldo(CUENTAS.CXC)),
      cxp: netoAcreedor(saldo(CUENTAS.CXP)),
      cuentas: {
        EFECTIVO: netoDeudor(saldo(CUENTAS.CAJA)),
        BCP: netoDeudor(saldo(CUENTAS.BCP)),
        BBVA: netoDeudor(saldo(CUENTAS.BBVA)),
        INTERBANK: netoDeudor(saldo(CUENTAS.INTERBANK)),
        POR_LIQUIDAR: netoDeudor(saldo(CUENTAS.PASARELA)),
      },
    },
    cuadreCuentas: await cuadrePorCuenta(cuentaId, {
      EFECTIVO: netoDeudor(saldo(CUENTAS.CAJA)),
      BCP: netoDeudor(saldo(CUENTAS.BCP)),
      BBVA: netoDeudor(saldo(CUENTAS.BBVA)),
      INTERBANK: netoDeudor(saldo(CUENTAS.INTERBANK)),
      POR_LIQUIDAR: netoDeudor(saldo(CUENTAS.PASARELA)),
    }),
    ultimoAsiento: asiento,
  };
}

export type EstadoCuadre = 'CUADRADO' | 'REVISAR';
export type EstadoConciliacion = 'RECONCILED' | 'UNRECONCILED';

export type CuadreCuenta = {
  ledger: number;
  operativo: number;
  cuadre: EstadoCuadre;
  conciliacion: EstadoConciliacion;
};

async function asientosDeCuentaCuadran(cuentaId: string, cuentaLedger: string) {
  const filas = await all<{ debe?: number; haber?: number }>(
    `SELECT COALESCE(SUM(l.debe), 0) AS debe, COALESCE(SUM(l.haber), 0) AS haber
     FROM journal_entries e
     JOIN journal_lines l ON l.entry_id = e.id AND l."cuentaId" = e."cuentaId"
     WHERE e."cuentaId" = ?
       AND EXISTS (
         SELECT 1 FROM journal_lines x
         WHERE x.entry_id = e.id AND x."cuentaId" = e."cuentaId" AND x.cuenta = ?
       )
     GROUP BY e.id`,
    [cuentaId, cuentaLedger]
  );
  return filas.every((f) => cents(Number(f.debe || 0)) === cents(Number(f.haber || 0)));
}

async function operativoPorCuenta(cuentaId: string) {
  const { leerPartes } = await import('@/lib/money');
  const { cuentaBancoDeCanal, saldosCuentasVacios } = await import('@/lib/cuentas-banco');
  const saldos = { ...saldosCuentasVacios(), POR_LIQUIDAR: 0 };
  const ventas = await all<{
    canal?: string;
    montoTotal?: number;
    estado?: string;
    partes?: string;
    id?: string;
  }>(`SELECT id, canal, "montoTotal", estado, partes FROM ventas WHERE "cuentaId" = ?`, [cuentaId]);
  const pagos = await all<{ ventaId?: string; estado?: string; montoNeto?: number; montoBruto?: number }>(
    `SELECT "ventaId", estado, "montoNeto", "montoBruto" FROM pagos WHERE "cuentaId" = ?`,
    [cuentaId]
  );
  const cubiertos = new Set(pagos.map((p) => p.ventaId).filter(Boolean));
  for (const venta of ventas) {
    const estado = String(venta.estado || '').toUpperCase();
    if (estado === 'ANULADA' || estado === 'ESPERA_PAGO' || estado === 'CAMBIO') continue;
    if (String(venta.canal || '').toUpperCase() === 'FIADO') continue;
    for (const parte of leerPartes(venta.partes, venta.canal, Number(venta.montoTotal || 0))) {
      if (parte.canal === 'TARJETA') {
        if (venta.id && cubiertos.has(venta.id)) continue;
        saldos.POR_LIQUIDAR = money(saldos.POR_LIQUIDAR + parte.monto);
        continue;
      }
      const cuenta = cuentaBancoDeCanal(parte.canal);
      if (!cuenta) continue;
      saldos[cuenta] = money(saldos[cuenta] + parte.monto);
    }
  }
  for (const pago of pagos) {
    const estado = String(pago.estado || '');
    if (estado === 'failed' || estado === 'refunded' || estado === 'settled') continue;
    saldos.POR_LIQUIDAR = money(saldos.POR_LIQUIDAR + Number(pago.montoNeto || 0));
  }
  const caja = [
    ...(await all<{ canal?: string; monto?: number }>(
      `SELECT canal, monto FROM gastos WHERE "cuentaId" = ?`,
      [cuentaId]
    )).map((r) => ({ ...r, tipo: 'gasto' as const })),
    ...(await all<{ canal?: string; monto?: number }>(
      `SELECT canal, monto FROM ingresos WHERE "cuentaId" = ?`,
      [cuentaId]
    )).map((r) => ({ ...r, tipo: 'ingreso' as const })),
  ];
  for (const mov of caja) {
    const canal = String(mov.canal || 'EFECTIVO').toUpperCase();
    const monto = money(Number(mov.monto || 0));
    const signo = mov.tipo === 'gasto' ? -1 : 1;
    if (canal === 'POR_LIQUIDAR' || canal === 'TARJETA') {
      saldos.POR_LIQUIDAR = money(saldos.POR_LIQUIDAR + signo * monto);
      continue;
    }
    const cuenta = cuentaBancoDeCanal(canal);
    if (!cuenta) continue;
    saldos[cuenta] = money(saldos[cuenta] + signo * monto);
  }
  return saldos;
}

async function cuadrePorCuenta(
  cuentaId: string,
  ledger: Record<CuentaTransferLibro, number>
): Promise<Record<CuentaTransferLibro, CuadreCuenta>> {
  const operativo = await operativoPorCuenta(cuentaId);
  const mapa: Record<CuentaTransferLibro, string> = {
    EFECTIVO: CUENTAS.CAJA,
    BCP: CUENTAS.BCP,
    BBVA: CUENTAS.BBVA,
    INTERBANK: CUENTAS.INTERBANK,
    POR_LIQUIDAR: CUENTAS.PASARELA,
  };
  const out = {} as Record<CuentaTransferLibro, CuadreCuenta>;
  for (const id of Object.keys(mapa) as CuentaTransferLibro[]) {
    const okLibro = await asientosDeCuentaCuadran(cuentaId, mapa[id]);
    const conciliado = Math.abs(money(ledger[id] - operativo[id])) < 0.01;
    out[id] = {
      ledger: ledger[id],
      operativo: operativo[id],
      cuadre: okLibro ? 'CUADRADO' : 'REVISAR',
      conciliacion: conciliado ? 'RECONCILED' : 'UNRECONCILED',
    };
  }
  return out;
}

export async function cifrasInicio(cuentaId: string) {
  await asegurarLibros(cuentaId);
  const hoy = diaNegocio();
  const dia = await cifrasPeriodo(cuentaId, hoy, hoy);
  const libro = await leerLibro(cuentaId);
  const cuentas = libro.saldos.cuentas;
  const cajaActual = money(Number(cuentas.EFECTIVO || 0));
  const billeterasActual = money(
    Number(cuentas.BCP || 0) + Number(cuentas.BBVA || 0) + Number(cuentas.INTERBANK || 0)
  );
  return {
    cajon: cajaActual,
    efectivoEnCaja: cajaActual,
    billeterasLiquidadas: billeterasActual,
    liquidadoPasarela: dia.banco,
    porLiquidarPasarela: libro.flujo.porLiquidar,
    digitalHoy: money(dia.billeteras + dia.banco),
    ventasHoy: dia.cobradasN,
    ventasMontoHoy: dia.ventasCobradas,
    entradasHoy: money(dia.ventasCobradas + dia.aportes),
    salidasHoy: money(dia.gastos + dia.retiros),
    saldoDisponible: money(cajaActual + billeterasActual),
    porCobrarFiado: libro.periodo.cxc,
    fiadosHoy: dia.fiadosN,
    cxcTotal: libro.periodo.cxc,
  };
}

const librosListos = new Map<string, Promise<void>>();
const LIBROS_VERSION = 3;

export async function asegurarLibros(cuentaId: string) {
  const prev = librosListos.get(cuentaId);
  if (prev) {
    await prev;
    return;
  }
  const meta = await all<{ version?: number }>(
    `SELECT version FROM ledger_meta WHERE "cuentaId" = ?`,
    [cuentaId]
  );
  if (Number(meta[0]?.version || 0) >= LIBROS_VERSION) {
    const vivos = await all<{ n?: number }>(
      `SELECT COUNT(*) AS n FROM journal_entries WHERE "cuentaId" = ?`,
      [cuentaId]
    );
    if (Number(vivos[0]?.n || 0) > 0) {
      librosListos.set(cuentaId, Promise.resolve());
      return;
    }
  }
  const job = backfillLibros(cuentaId).catch((error) => {
    librosListos.delete(cuentaId);
    throw error;
  });
  librosListos.set(cuentaId, job);
  await job;
}

async function backfillLibros(cuentaId: string) {
  await transaction(async (tx) => {
    const meta = await tx.get<{ version?: number }>(
      `SELECT version FROM ledger_meta WHERE "cuentaId" = ?`,
      [cuentaId]
    );
    if (Number(meta?.version || 0) >= LIBROS_VERSION) {
      const vivos = await tx.get<{ n?: number }>(
        `SELECT COUNT(*) AS n FROM journal_entries WHERE "cuentaId" = ?`,
        [cuentaId]
      );
      if (Number(vivos?.n || 0) > 0) return;
    }
    if (Number(meta?.version || 0) < LIBROS_VERSION) {
      await tx.run(`DELETE FROM journal_lines WHERE "cuentaId" = ?`, [cuentaId]);
      await tx.run(`DELETE FROM journal_entries WHERE "cuentaId" = ?`, [cuentaId]);
    }
    const ya = await tx.get<{ n?: number }>(
      `SELECT COUNT(*) AS n FROM journal_entries WHERE "cuentaId" = ? AND referencia = 'apertura:inventario'`,
      [cuentaId]
    );
    if (!Number(ya?.n || 0)) {
      const productos = await tx.all<{ stock?: number; stockAlmacen?: number; costo?: number }>(
        `SELECT stock, "stockAlmacen", costo FROM productos WHERE "cuentaId" = ?`,
        [cuentaId]
      );
      const ventasCosto = await tx.all<{ costo?: number; estado?: string }>(
        `SELECT "costoTotal" AS costo, estado FROM ventas WHERE "cuentaId" = ?`,
        [cuentaId]
      );
      let actual = 0;
      for (const p of productos) {
        actual = money(actual + (Number(p.stock || 0) + Number(p.stockAlmacen || 0)) * Number(p.costo || 0));
      }
      let historico = 0;
      for (const v of ventasCosto) {
        const estado = String(v.estado || '').toUpperCase();
        if (estado === 'ANULADA' || estado === 'ESPERA_PAGO') continue;
        historico = money(historico + Number(v.costo || 0));
      }
      const apertura = money(Math.max(0, actual + Math.max(0, historico)));
      if (apertura > 0) {
        await asentar(tx, {
          cuentaId,
          descripcion: 'Apertura de inventario',
          referencia: 'apertura:inventario',
          usuario: 'sistema',
          ambito: 'NEGOCIO',
          lineas: [
            { cuenta: CUENTAS.INVENTARIO, debe: apertura },
            { cuenta: CUENTAS.CAPITAL, haber: apertura },
          ],
        });
      }
    }

    const ventas = await tx.all<VentaLibro>(
      `SELECT id, "createdAt", "montoTotal", "costoTotal", canal, descripcion, estado, partes
       FROM ventas WHERE "cuentaId" = ? ORDER BY "createdAt" ASC`,
      [cuentaId]
    );
    for (const venta of ventas) {
      await asentarVenta(tx, { cuentaId, usuario: 'sistema', venta, reversoEnFechaOriginal: true });
    }

    const ingresos = await tx.all<{
      id: string;
      descripcion: string;
      monto: number;
      canal: string;
      createdAt: string;
    }>(`SELECT id, descripcion, monto, canal, "createdAt" FROM ingresos WHERE "cuentaId" = ?`, [cuentaId]);
    for (const row of ingresos) {
      if (String(row.descripcion || '').includes('#xfer:')) continue;
      await asentarCaja(tx, { cuentaId, usuario: 'sistema', tipo: 'ingreso', ...row });
    }
    const gastos = await tx.all<{
      id: string;
      descripcion: string;
      monto: number;
      canal: string;
      createdAt: string;
    }>(`SELECT id, descripcion, monto, canal, "createdAt" FROM gastos WHERE "cuentaId" = ?`, [cuentaId]);
    for (const row of gastos) {
      if (String(row.descripcion || '').includes('#xfer:')) continue;
      await asentarCaja(tx, { cuentaId, usuario: 'sistema', tipo: 'gasto', ...row });
    }

    const arqueos = await tx.all<{
      id: string;
      createdAt: string;
      diferencia: number;
      motivo?: string;
    }>(`SELECT id, "createdAt", diferencia, motivo FROM arqueos WHERE "cuentaId" = ?`, [cuentaId]);
    for (const row of arqueos) {
      await asentarArqueo(tx, { cuentaId, usuario: 'sistema', ...row });
    }

    const cxcs = await tx.all<{
      id: string;
      createdAt: string;
      monto: number;
      estado: string;
      ventaId?: string;
    }>(`SELECT id, "createdAt", monto, estado, "ventaId" FROM cuentas_por_cobrar WHERE "cuentaId" = ?`, [cuentaId]);
    for (const row of cxcs) {
      await asentarCxcSuelta(tx, { cuentaId, usuario: 'sistema', ...row });
      if (String(row.estado || '').toUpperCase() !== 'PAGADA') continue;
      if (row.ventaId) {
        const venta = await tx.get<{ estado?: string; canal?: string }>(
          `SELECT estado, canal FROM ventas WHERE id = ? AND "cuentaId" = ?`,
          [row.ventaId, cuentaId]
        );
        if (String(venta?.estado || '').toUpperCase() === 'ANULADA') continue;
        if (String(venta?.canal || '').toUpperCase() !== 'FIADO' && !row.ventaId) continue;
      }
      await asentarCobroFiado(tx, {
        cuentaId,
        usuario: 'sistema',
        cxcId: row.id,
        monto: Number(row.monto || 0),
        createdAt: row.createdAt,
      });
    }

    const cxps = await tx.all<{ id: string; createdAt: string; monto: number; estado: string }>(
      `SELECT id, "createdAt", monto, estado FROM cuentas_por_pagar WHERE "cuentaId" = ?`,
      [cuentaId]
    );
    for (const row of cxps) {
      await asentarCxp(tx, { cuentaId, usuario: 'sistema', ...row });
      if (String(row.estado || '').toUpperCase() === 'PAGADA') {
        await asentarPagoCxp(tx, { cuentaId, usuario: 'sistema', id: row.id, monto: Number(row.monto || 0) });
      }
    }

    const pagos = await tx.all<{ id: string; montoNeto?: number; estado?: string; updatedAt?: string; createdAt?: string }>(
      `SELECT id, "montoNeto", estado, "updatedAt", "createdAt" FROM pagos WHERE "cuentaId" = ?`,
      [cuentaId]
    );
    for (const pago of pagos) {
      if (String(pago.estado || '') !== 'settled') continue;
      await asentarLiquidacionTarjeta(tx, {
        cuentaId,
        usuario: 'sistema',
        pagoId: pago.id,
        neto: Number(pago.montoNeto || 0),
        createdAt: pago.updatedAt || pago.createdAt,
      });
    }

    await tx.run(
      `INSERT INTO ledger_meta ("cuentaId", version) VALUES (?, ?)
       ON CONFLICT ("cuentaId") DO UPDATE SET version = EXCLUDED.version`,
      [cuentaId, LIBROS_VERSION]
    );
  });
}
