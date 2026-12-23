import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { leerContextoVoz } from '@/lib/flujo/voz-contexto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const PROMPT =
  'Transcripción literal de un punto de venta en Perú. No corrijas, no redondees y no completes números. ' +
  'Conserva cada dígito tal como se escucha: soles, yape, plin, transferencia, RUC, IGV, subtotal, vuelto.';

function proveedor() {
  const openai = String(process.env.OPENAI_API_KEY || '').trim();
  if (openai) {
    return {
      nombre: 'openai',
      key: openai,
      url: 'https://api.openai.com/v1/audio/transcriptions',
      model: 'whisper-1',
    };
  }
  const groq = String(process.env.GROQ_API_KEY || '').trim();
  if (groq) {
    return {
      nombre: 'groq',
      key: groq,
      url: 'https://api.groq.com/openai/v1/audio/transcriptions',
      model: 'whisper-large-v3-turbo',
    };
  }
  return null;
}

export async function POST(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;

  const stt = proveedor();
  if (!stt) {
    return NextResponse.json(
      {
        error:
          'Falta OPENAI_API_KEY o GROQ_API_KEY. Sin esa variable no hay transcripción literal. ' +
          'Cárgala en Vercel Production y Preview. Ruta: /api/voz/transcribir.',
      },
      { status: 503 }
    );
  }

  try {
    const form = await request.formData();
    const audio = form.get('audio');
    if (!(audio instanceof Blob) || audio.size < 200) {
      return NextResponse.json({ error: 'El audio llegó vacío. Ruta: /api/voz/transcribir.' }, { status: 400 });
    }
    if (audio.size > 4_000_000) {
      return NextResponse.json({ error: 'El audio es demasiado largo. Ruta: /api/voz/transcribir.' }, { status: 413 });
    }
    const nombre = String(form.get('nombre') || 'voz.webm');
    const contexto = await Promise.race([
      leerContextoVoz(cuentaId),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 350)),
    ]);
    const prompt = [PROMPT, contexto?.prompt || 'Moneda: soles (PEN).'].join(' ').slice(0, 800);
    const cuerpo = new FormData();
    cuerpo.set('file', audio, nombre);
    cuerpo.set('model', stt.model);
    cuerpo.set('language', 'es');
    cuerpo.set('temperature', '0');
    cuerpo.set('prompt', prompt);
    const inicio = Date.now();
    const res = await fetch(stt.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stt.key}` },
      body: cuerpo,
    });
    const data = (await res.json().catch(() => ({}))) as { text?: string; error?: { message?: string } };
    if (!res.ok) {
      console.info(JSON.stringify({ voz: 'stt', provider: stt.nombre, ok: false, status: res.status, ms: Date.now() - inicio }));
      return NextResponse.json(
        { error: data.error?.message || 'El servicio de transcripción no respondió. Ruta: /api/voz/transcribir.' },
        { status: 502 }
      );
    }
    const text = String(data.text || '').replace(/\s+/g, ' ').trim();
    console.info(
      JSON.stringify({
        voz: 'stt',
        provider: stt.nombre,
        ok: true,
        bytes: audio.size,
        chars: text.length,
        ms: Date.now() - inicio,
      })
    );
    return NextResponse.json({ text, provider: stt.nombre });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo transcribir';
    console.info(JSON.stringify({ voz: 'stt', ok: false, error: mensaje }));
    return NextResponse.json({ error: `${mensaje}. Ruta: /api/voz/transcribir.` }, { status: 500 });
  }
}
