import { postJournalEntry, type JournalPosted } from '@/lib/flujo/post-journal-entry';
import {
  CONFIANZA_ALTA,
  esCuentaVoz,
  esTipoVoz,
  initialValuesDe,
  type InitialValuesMovimiento,
  type RespuestaVoz,
} from '@/lib/voz/schema';

export type AccionVozEjecutada =
  | { modo: 'asentado'; posted: JournalPosted; texto: string; initialValues: InitialValuesMovimiento }
  | { modo: 'modal'; initialValues: InitialValuesMovimiento };

function etiquetaCuenta(respuesta: RespuestaVoz) {
  if (respuesta.canal === 'YAPE') return 'Yape · BCP';
  if (respuesta.canal === 'PLIN') return 'Plin · BBVA';
  return respuesta.cuenta || '—';
}

function textoDe(respuesta: RespuestaVoz) {
  const tipo = respuesta.tipo === 'entrada' ? 'Entrada' : respuesta.tipo === 'retiro' ? 'Retiro' : 'Salida';
  const monto = respuesta.monto == null ? 'S/ —' : `S/ ${respuesta.monto.toFixed(2)}`;
  return `${tipo} · ${monto} · ${etiquetaCuenta(respuesta)} · ${respuesta.nota || '—'}`;
}

/** Asienta solo si monto, tipo, cuenta y confianza están completos. Si falta un dato, abre el modal. */
export async function executeVoiceAction(
  respuesta: RespuestaVoz,
  opts?: { rawTranscript?: string; id?: string; signal?: AbortSignal }
): Promise<AccionVozEjecutada> {
  const initialValues = initialValuesDe(respuesta);
  const completo =
    respuesta.monto != null &&
    respuesta.monto > 0 &&
    esTipoVoz(respuesta.tipo) &&
    esCuentaVoz(respuesta.cuenta) &&
    respuesta.confianza >= CONFIANZA_ALTA;

  if (!completo || !esTipoVoz(respuesta.tipo) || !esCuentaVoz(respuesta.cuenta) || respuesta.monto == null) {
    return { modo: 'modal', initialValues };
  }

  const posted = await postJournalEntry({
    tipo: respuesta.tipo,
    monto: respuesta.monto,
    cuenta: respuesta.canal || respuesta.cuenta,
    nota: respuesta.nota,
    rawTranscript: opts?.rawTranscript || respuesta.nota,
    id: opts?.id || `voz-${Date.now()}`,
    signal: opts?.signal,
  });

  return { modo: 'asentado', posted, texto: textoDe(respuesta), initialValues };
}
