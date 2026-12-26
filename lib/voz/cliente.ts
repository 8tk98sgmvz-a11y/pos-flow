import { normalizarRespuestaVoz, type RespuestaVoz } from '@/lib/voz/schema';

export async function interpretarAudioVoz(blob: Blob, mimeType: string, signal?: AbortSignal) {
  const body = new FormData();
  body.set('audio', blob, mimeType.includes('mp4') ? 'voz.m4a' : 'voz.webm');
  body.set('mimeType', mimeType || blob.type || 'audio/webm');
  const res = await fetch('/api/voz', { method: 'POST', body, signal });
  const data = (await res.json().catch(() => ({}))) as RespuestaVoz & { error?: string; transcript?: string };
  if (!res.ok) throw new Error(data.error || 'No se pudo interpretar el audio');
  return { ...normalizarRespuestaVoz(data), transcript: String(data.transcript || '').trim() };
}
