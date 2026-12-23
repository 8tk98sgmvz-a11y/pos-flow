import type { CanalGasto } from '@/lib/caja';
import { pingLive } from '@/lib/live';
import { tagNaturaleza, tipoANaturaleza, type TipoMovUi } from '@/lib/flujo/naturaleza';
import {
  centsDeMonto,
  desdeCents,
  type AmbitoVoz,
  type CuentaTransfer,
  type ScopeTransfer,
} from '@/lib/flujo/fast-finance-parser';
import { guardarUltimoBolsillo } from '@/lib/flujo/preferencias';
import { anotarCajaPendiente, quitarCajaPendiente } from '@/lib/flujo/caja-pendiente';

export type JournalPosted = {
  id: string;
  tipo: 'gasto' | 'ingreso';
  monto: number;
  canal: CanalGasto | 'POR_LIQUIDAR';
  descripcion: string;
  createdAt: string;
  naturaleza: TipoMovUi;
  transferGroupId?: string;
  ids?: string[];
};

function descripcionDe(naturaleza: TipoMovUi, nota: string | undefined, ambito: AmbitoVoz) {
  const nat = tipoANaturaleza(naturaleza);
  const titulo =
    String(nota || '').trim() || (nat === 'aporte' ? 'Entrada' : nat === 'retiro' ? 'Retiro' : 'Salida');
  return `${titulo} ${tagNaturaleza(nat)} #amb:${ambito}`.trim();
}

async function esperar(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson(url: string, body: unknown, signal?: AbortSignal) {
  let ultimo = 'Sin conexión con Neon';
  for (let intento = 0; intento < 3; intento += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; pendiente?: boolean };
      if (res.ok && data.ok !== false) return data;
      ultimo = data.error || `Neon respondió ${res.status}`;
      if (res.status >= 400 && res.status < 500) break;
    } catch (error) {
      if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw error;
      ultimo = error instanceof Error ? error.message : 'Sin conexión con Neon';
    }
    await esperar(220 * (intento + 1));
  }
  throw new Error(ultimo);
}

/** Asiento optimista de caja. El libro se escribe en el servidor; el cliente no borra filas. */
export async function postJournalEntry(input: {
  tipo: TipoMovUi;
  monto: number;
  cuenta: CanalGasto;
  nota?: string;
  ambito?: AmbitoVoz;
  rawTranscript?: string;
  id?: string;
  signal?: AbortSignal;
}): Promise<JournalPosted> {
  const montoCents = centsDeMonto(Number(input.monto || 0));
  const monto = desdeCents(montoCents);
  if (monto <= 0) throw new Error('Monto inválido');
  const ambito: AmbitoVoz = input.ambito === 'PERSONAL' ? 'PERSONAL' : 'NEGOCIO';
  const naturaleza = tipoANaturaleza(input.tipo);
  const tipoCaja = naturaleza === 'aporte' ? 'ingreso' : 'gasto';
  const posted: JournalPosted = {
    id: input.id || `${tipoCaja === 'gasto' ? 'g' : 'in'}-voz-${Date.now()}`,
    tipo: tipoCaja,
    monto,
    canal: input.cuenta,
    descripcion: descripcionDe(input.tipo, input.nota, ambito),
    createdAt: new Date().toISOString(),
    naturaleza: input.tipo,
  };

  anotarCajaPendiente({
    id: posted.id,
    descripcion: posted.descripcion,
    monto: posted.monto,
    canal: posted.canal,
    createdAt: posted.createdAt,
    tipo: posted.tipo,
  });
  if (posted.canal !== 'POR_LIQUIDAR') guardarUltimoBolsillo(posted.canal);

  try {
    await postJson(
      '/api/caja',
      {
        tipo: posted.tipo,
        id: posted.id,
        descripcion: posted.descripcion,
        monto: posted.monto,
        canal: posted.canal,
        createdAt: posted.createdAt,
        ambito,
        raw_transcript: String(input.rawTranscript || ''),
      },
      input.signal
    );
    pingLive();
    return posted;
  } catch (error) {
    quitarCajaPendiente(posted.id);
    throw error;
  }
}

/** Transferencia atómica: un grupo, dos patas de caja, un asiento. */
export async function postTransferEntry(input: {
  amount: number;
  fromAccountId: CuentaTransfer;
  toAccountId: CuentaTransfer;
  scope?: ScopeTransfer;
  feeAmount?: number | null;
  descripcion?: string;
  rawTranscript?: string;
  id?: string;
  signal?: AbortSignal;
}): Promise<JournalPosted> {
  const amountCents = centsDeMonto(Number(input.amount || 0));
  const amount = desdeCents(amountCents);
  const feeCents = input.feeAmount ? centsDeMonto(Number(input.feeAmount)) : 0;
  const feeAmount = desdeCents(Math.max(0, feeCents));
  if (amount <= 0) throw new Error('Monto inválido');
  if (!input.fromAccountId || !input.toAccountId || input.fromAccountId === input.toAccountId) {
    throw new Error('Faltan las cuentas de la transferencia');
  }
  const transferGroupId = input.id || `xfer-voz-${Date.now()}`;
  const createdAt = new Date().toISOString();
  const descripcion = String(input.descripcion || `Transferencia ${input.fromAccountId} a ${input.toAccountId}`);
  const posted: JournalPosted = {
    id: transferGroupId,
    tipo: 'gasto',
    monto: amount,
    canal: input.fromAccountId === 'POR_LIQUIDAR' ? 'POR_LIQUIDAR' : input.fromAccountId,
    descripcion,
    createdAt,
    naturaleza: 'salida',
    transferGroupId,
    ids: [`${transferGroupId}:out`, `${transferGroupId}:in`],
  };

  anotarCajaPendiente({
    id: `${transferGroupId}:out`,
    descripcion,
    monto: desdeCents(amountCents + feeCents),
    canal: posted.canal,
    createdAt,
    tipo: 'gasto',
  });
  anotarCajaPendiente({
    id: `${transferGroupId}:in`,
    descripcion,
    monto: amount,
    canal: input.toAccountId,
    createdAt,
    tipo: 'ingreso',
  });

  try {
    try {
      await postJson(
        '/api/caja',
        {
          accion: 'transferencia',
          transferGroupId,
          idempotencyKey: transferGroupId,
          fromAccountId: input.fromAccountId,
          toAccountId: input.toAccountId,
          amount,
          feeAmount,
          scope: input.scope || 'PUENTE',
          descripcion,
          raw_transcript: String(input.rawTranscript || ''),
          createdAt,
        },
        input.signal
      );
    } catch (error) {
      quitarCajaPendiente(`${transferGroupId}:out`);
      quitarCajaPendiente(`${transferGroupId}:in`);
      throw error;
    }
    pingLive();
    return posted;
  } catch (error) {
    if (input.signal?.aborted) {
      quitarCajaPendiente(`${transferGroupId}:out`);
      quitarCajaPendiente(`${transferGroupId}:in`);
    }
    throw error;
  }
}

/** Contra-asiento: nunca DELETE. Reintenta si el alta todavía no llegó al servidor. */
export async function revertirJournalEntry(posted: JournalPosted, signal?: AbortSignal) {
  if (posted.transferGroupId) {
    for (const id of posted.ids || [`${posted.transferGroupId}:out`, `${posted.transferGroupId}:in`]) {
      quitarCajaPendiente(id);
    }
    let ultimo = '';
    for (let i = 0; i < 8; i += 1) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const res = await fetch('/api/caja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'reverso-transferencia', transferGroupId: posted.transferGroupId }),
        signal,
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; pendiente?: boolean; error?: string };
      if (res.ok && data.ok !== false && !data.pendiente) {
        pingLive();
        return true;
      }
      if (data.pendiente || res.status === 404) {
        ultimo = '';
        await esperar(180);
        continue;
      }
      ultimo = data.error || 'No se pudo deshacer';
      break;
    }
    if (!ultimo) return true;
    throw new Error(ultimo);
  }
  quitarCajaPendiente(posted.id);
  let ultimo = '';
  for (let i = 0; i < 8; i += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const res = await fetch('/api/caja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accion: 'reverso', id: posted.id, tipo: posted.tipo }),
      signal,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; pendiente?: boolean; error?: string };
    if (res.ok && data.ok !== false && !data.pendiente) {
      pingLive();
      return true;
    }
    if (data.pendiente || res.status === 404) {
      ultimo = '';
      await esperar(180);
      continue;
    }
    ultimo = data.error || 'No se pudo deshacer';
    break;
  }
  if (!ultimo) return true;
  throw new Error(ultimo);
}
