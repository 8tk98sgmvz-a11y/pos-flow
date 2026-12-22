import type { CanalGasto } from '@/lib/caja';
import { pingLive } from '@/lib/live';
import { money } from '@/lib/money';
import { tagNaturaleza, tipoANaturaleza, type TipoMovUi } from '@/lib/flujo/naturaleza';
import { guardarUltimoBolsillo } from '@/lib/flujo/preferencias';
import { anotarCajaPendiente, quitarCajaPendiente } from '@/lib/flujo/caja-pendiente';

export type JournalPosted = {
  id: string;
  tipo: 'gasto' | 'ingreso';
  monto: number;
  canal: CanalGasto;
  descripcion: string;
  createdAt: string;
  naturaleza: TipoMovUi;
};

function descripcionDe(naturaleza: TipoMovUi, nota?: string) {
  const nat = tipoANaturaleza(naturaleza);
  const titulo =
    String(nota || '').trim() || (nat === 'aporte' ? 'Entrada' : nat === 'retiro' ? 'Retiro' : 'Salida');
  return `${titulo} ${tagNaturaleza(nat)}`.trim();
}

async function esperar(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Asiento optimista de caja. El libro se escribe en el servidor; el cliente no borra filas. */
export async function postJournalEntry(input: {
  tipo: TipoMovUi;
  monto: number;
  cuenta: CanalGasto;
  nota?: string;
  id?: string;
  signal?: AbortSignal;
}): Promise<JournalPosted> {
  const monto = money(Number(input.monto || 0));
  if (monto <= 0) throw new Error('Monto inválido');
  const naturaleza = tipoANaturaleza(input.tipo);
  const tipoCaja = naturaleza === 'aporte' ? 'ingreso' : 'gasto';
  const posted: JournalPosted = {
    id: input.id || `${tipoCaja === 'gasto' ? 'g' : 'in'}-voz-${Date.now()}`,
    tipo: tipoCaja,
    monto,
    canal: input.cuenta,
    descripcion: descripcionDe(input.tipo, input.nota),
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
  guardarUltimoBolsillo(posted.canal);

  try {
    const res = await fetch('/api/caja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipo: posted.tipo,
        id: posted.id,
        descripcion: posted.descripcion,
        monto: posted.monto,
        canal: posted.canal,
        createdAt: posted.createdAt,
      }),
      signal: input.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || data.ok === false) {
      quitarCajaPendiente(posted.id);
      throw new Error(data.error || 'No se pudo registrar el movimiento');
    }
    pingLive();
    return posted;
  } catch (error) {
    if (input.signal?.aborted) {
      quitarCajaPendiente(posted.id);
    }
    throw error;
  }
}

/** Contra-asiento: nunca DELETE. Reintenta si el alta todavía no llegó al servidor. */
export async function revertirJournalEntry(posted: JournalPosted, signal?: AbortSignal) {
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
