import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { normalizarRespuestaVoz } from '@/lib/voz/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MODELO = 'gemini-2.5-flash';

const INSTRUCCION = `Eres el agente de caja de un punto de venta en Perú. Escucha el audio y devuelve SOLO JSON.
Campos: tipo, monto, cuenta, canal, nota, confianza, transcript.
tipo: "entrada" (cobro, venta, aporte), "salida" (gasto operativo) o "retiro" (retiro de caja o transferencia interna; no es gasto operativo).
cuenta: "EFECTIVO", "BCP", "BBVA" o "INTERBANK". Son las únicas cuentas líquidas.
canal: "EFECTIVO", "BCP", "BBVA", "INTERBANK", "YAPE" o "PLIN".
Yape no es una cuenta: cuenta BCP y canal YAPE. Plin no es una cuenta: cuenta BBVA y canal PLIN.
Efectivo o caja es cuenta EFECTIVO y canal EFECTIVO. Transferencia bancaria es INTERBANK.
monto: número en soles con hasta 2 decimales. No inventes ni redondees. Un RUC de 8 a 11 dígitos no es un monto.
nota: concepto corto.
confianza: número de 0 a 1. Baja la confianza si el monto, el tipo o la cuenta son dudosos.
transcript: texto literal escuchado.
Si falta un dato, deja el campo vacío y baja la confianza.`;

function claveGemini() {
  return String(process.env.GEMINI_API_KEY || '').trim();
}

function mimeSeguro(raw: string, fallback: string) {
  const mime = String(raw || fallback || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (mime === 'audio/mp4' || mime === 'audio/aac' || mime === 'audio/mpeg' || mime === 'audio/wav' || mime === 'audio/webm' || mime === 'audio/ogg') {
    return mime;
  }
  if (mime === 'audio/x-m4a' || mime === 'audio/m4a') return 'audio/mp4';
  return 'audio/webm';
}

export async function POST(request: Request) {
  const cuentaId = await exigirCuentaId();
  if (cuentaId instanceof NextResponse) return cuentaId;

  const key = claveGemini();
  if (!key) {
    return NextResponse.json(
      {
        error:
          'Falta GEMINI_API_KEY. Cárgala en .env.local y en Vercel Production y Preview. Ruta: /api/voz.',
      },
      { status: 503 }
    );
  }

  try {
    const form = await request.formData();
    const audio = form.get('audio');
    if (!(audio instanceof Blob) || audio.size < 200) {
      return NextResponse.json({ error: 'El audio llegó vacío. Ruta: /api/voz.' }, { status: 400 });
    }
    if (audio.size > 4_000_000) {
      return NextResponse.json({ error: 'El audio es demasiado largo. Ruta: /api/voz.' }, { status: 413 });
    }

    const mimeType = mimeSeguro(String(form.get('mimeType') || ''), audio.type);
    const bytes = Buffer.from(await audio.arrayBuffer());
    const inicio = Date.now();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: INSTRUCCION },
                { inline_data: { mime_type: mimeType, data: bytes.toString('base64') } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                tipo: { type: 'STRING' },
                monto: { type: 'NUMBER' },
                cuenta: { type: 'STRING' },
                canal: { type: 'STRING' },
                nota: { type: 'STRING' },
                confianza: { type: 'NUMBER' },
                transcript: { type: 'STRING' },
              },
              required: ['tipo', 'monto', 'cuenta', 'canal', 'nota', 'confianza'],
            },
          },
        }),
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    if (!res.ok) {
      console.info(JSON.stringify({ voz: 'gemini', ok: false, status: res.status, ms: Date.now() - inicio }));
      return NextResponse.json(
        { error: data.error?.message || 'Gemini no respondió. Ruta: /api/voz.' },
        { status: 502 }
      );
    }

    const texto = String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    let parsed: unknown = {};
    try {
      parsed = JSON.parse(texto);
    } catch {
      return NextResponse.json({ error: 'Gemini no devolvió JSON. Ruta: /api/voz.' }, { status: 502 });
    }
    const respuesta = normalizarRespuestaVoz(parsed);
    const transcript = String((parsed as { transcript?: string }).transcript || '').trim();
    console.info(
      JSON.stringify({
        voz: 'gemini',
        ok: true,
        bytes: audio.size,
        mimeType,
        confianza: respuesta.confianza,
        ms: Date.now() - inicio,
      })
    );
    return NextResponse.json({ ...respuesta, transcript });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo interpretar el audio';
    return NextResponse.json({ error: `${mensaje}. Ruta: /api/voz.` }, { status: 500 });
  }
}
