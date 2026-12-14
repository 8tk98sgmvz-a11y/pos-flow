export const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] as const;

type Detector = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

type Controles = { stop: () => void };

function soportaNativo() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window;
}

function detectorNativo(): Detector | null {
  const Ctor = (window as unknown as {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }).BarcodeDetector;
  if (!Ctor) return null;
  const listas = [
    [...FORMATOS],
    ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39'],
    ['qr_code', 'ean_13', 'code_128'],
  ];
  for (const formats of listas) {
    try {
      return new Ctor({ formats });
    } catch {
      /* este navegador no acepta algún formato */
    }
  }
  return null;
}

function contraste(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const frame = ctx.getImageData(0, 0, w, h);
  const px = frame.data;
  const factor = 1.28;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = Math.max(0, Math.min(255, (px[i] - 128) * factor + 128));
    px[i + 1] = Math.max(0, Math.min(255, (px[i + 1] - 128) * factor + 128));
    px[i + 2] = Math.max(0, Math.min(255, (px[i + 2] - 128) * factor + 128));
  }
  ctx.putImageData(frame, 0, 0);
}

/** Recorta el centro del video: ahí está el visor, y el brillo de alrededor no estorba. */
async function leerConZxing(video: HTMLVideoElement, onCodigo: (codigo: string) => void): Promise<Controles> {
  const { BrowserMultiFormatReader } = await import('@zxing/browser');
  const { DecodeHintType, BarcodeFormat } = await import('@zxing/library');
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.QR_CODE,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  const reader = new BrowserMultiFormatReader(hints);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let vivo = true;

  const tick = () => {
    if (!vivo) return;
    if (ctx && video.readyState >= 2 && video.videoWidth > 0) {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const cw = Math.max(1, Math.floor(vw * 0.72));
      const ch = Math.max(1, Math.floor(vh * 0.46));
      const sx = Math.floor((vw - cw) / 2);
      const sy = Math.floor((vh - ch) / 2);
      const dw = 720;
      const dh = Math.max(1, Math.round((dw * ch) / cw));
      if (canvas.width !== dw) canvas.width = dw;
      if (canvas.height !== dh) canvas.height = dh;
      ctx.drawImage(video, sx, sy, cw, ch, 0, 0, dw, dh);
      contraste(ctx, dw, dh);
      try {
        const value = reader.decodeFromCanvas(canvas).getText()?.trim();
        if (value) onCodigo(value);
      } catch {
        /* el cuadro no trae un código */
      }
    }
    if (vivo) window.setTimeout(tick, 90);
  };
  tick();
  return { stop: () => { vivo = false; } };
}

/** Lee el video en vivo. BarcodeDetector si el navegador lo trae; si no, ZXing sobre el visor. */
export async function leerVideo(
  video: HTMLVideoElement,
  onCodigo: (codigo: string) => void
): Promise<Controles> {
  const nativo = soportaNativo() ? detectorNativo() : null;
  if (nativo) {
    let vivo = true;
    const tick = async () => {
      if (!vivo) return;
      try {
        if (video.readyState >= 2) {
          const codes = await nativo.detect(video);
          const value = String(codes[0]?.rawValue || '').trim();
          if (value) onCodigo(value);
        }
      } catch {
        /* frame sin código */
      }
      if (vivo) window.setTimeout(() => void tick(), 70);
    };
    void tick();
    return { stop: () => { vivo = false; } };
  }
  return leerConZxing(video, onCodigo);
}

export async function linterna(track: MediaStreamTrack | undefined, on: boolean) {
  if (!track) return false;
  const caps = track.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
  if (!caps?.torch) return false;
  await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
  return true;
}

export function puedeLinterna(track: MediaStreamTrack | undefined) {
  const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
  return Boolean(caps?.torch);
}

export async function enfocarContinuo(track: MediaStreamTrack | undefined) {
  if (!track) return;
  try {
    await track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] });
  } catch {
    /* el teléfono no deja fijar el foco */
  }
}
