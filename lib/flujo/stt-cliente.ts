export const SILENCIO_MS = 1400;

export function leerSilencioMs() {
  if (typeof window === 'undefined') return SILENCIO_MS;
  const n = Number(window.localStorage.getItem('pos-voz-silencio-ms') || SILENCIO_MS);
  if (!Number.isFinite(n)) return SILENCIO_MS;
  return Math.min(4000, Math.max(600, Math.round(n)));
}

export function mimeGrabacion() {
  if (typeof MediaRecorder === 'undefined') return '';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  return '';
}

export function nombreGrabacion(mime: string) {
  return mime.includes('mp4') ? 'voz.m4a' : 'voz.webm';
}

export async function transcribirAudio(blob: Blob, nombre: string, signal?: AbortSignal) {
  const body = new FormData();
  body.set('audio', blob, nombre);
  body.set('nombre', nombre);
  const res = await fetch('/api/voz/transcribir', { method: 'POST', body, signal });
  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string; provider?: string };
  if (!res.ok) throw new Error(data.error || 'No se pudo transcribir');
  return { text: String(data.text || '').trim(), provider: String(data.provider || '') };
}

export async function precargarContextoVoz() {
  try {
    await fetch('/api/voz/contexto');
  } catch {
    /* el contexto es ayuda; la transcripción sigue sin él */
  }
}
