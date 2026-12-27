export const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] as const;

type Detector = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>>;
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

type Caps = MediaTrackCapabilities & {
  zoom?: { min?: number; max?: number };
  focusMode?: string[];
  exposureMode?: string[];
  exposureCompensation?: { min?: number; max?: number };
  whiteBalanceMode?: string[];
};

function capsDe(track: MediaStreamTrack | undefined) {
  return track?.getCapabilities?.() as Caps | undefined;
}

/** Recorte del visor. 2 acerca el centro para códigos chicos sin pedir otro permiso. */
function cuadro(video: HTMLVideoElement, acercar: number) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const escala = acercar >= 2 ? 0.4 : 0.72;
  const alto = acercar >= 2 ? 0.28 : 0.46;
  const cw = Math.max(1, Math.floor(vw * escala));
  const ch = Math.max(1, Math.floor(vh * alto));
  return { cw, ch, sx: Math.floor((vw - cw) / 2), sy: Math.floor((vh - ch) / 2) };
}

let lienzo: HTMLCanvasElement | null = null;

function pintar(video: HTMLVideoElement, acercar: number, reforzar = false) {
  if (!lienzo) lienzo = document.createElement('canvas');
  const canvas = lienzo;
  const ctx = canvas.getContext('2d', { willReadFrequently: reforzar });
  if (!ctx || video.readyState < 2 || video.videoWidth < 1) return null;
  const { cw, ch, sx, sy } = cuadro(video, acercar);
  const dw = acercar >= 2 ? 800 : 640;
  const dh = Math.max(1, Math.round((dw * ch) / cw));
  canvas.width = dw;
  canvas.height = dh;
  ctx.drawImage(video, sx, sy, cw, ch, 0, 0, dw, dh);
  if (reforzar) contraste(ctx, dw, dh);
  return canvas;
}

/** Recorta el centro del video: ahí está el visor, y el brillo de alrededor no estorba. */
async function leerConZxing(
  video: HTMLVideoElement,
  onCodigo: (codigo: string) => void,
  acercar: () => number
): Promise<Controles> {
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
  const reader = new BrowserMultiFormatReader(hints);
  let vivo = true;
  let cuadroN = 0;

  const tick = () => {
    if (!vivo) return;
    cuadroN += 1;
    const canvas = pintar(video, acercar(), cuadroN % 4 === 0);
    if (canvas) {
      try {
        const value = reader.decodeFromCanvas(canvas).getText()?.trim();
        if (value) onCodigo(value);
      } catch {
        /* el cuadro no trae un código */
      }
    }
    if (vivo) window.requestAnimationFrame(tick);
  };
  tick();
  return { stop: () => { vivo = false; } };
}

/** Lee el video en vivo. BarcodeDetector si el navegador lo trae; si no, ZXing sobre el visor. */
export async function leerVideo(
  video: HTMLVideoElement,
  onCodigo: (codigo: string) => void,
  acercar: () => number = () => 1
): Promise<Controles> {
  const nativo = soportaNativo() ? detectorNativo() : null;
  if (nativo) {
    let vivo = true;
    let ocupado = false;
    const tick = async () => {
      if (!vivo || ocupado) return;
      ocupado = true;
      try {
        if (video.readyState >= 2) {
          const fuente = acercar() >= 2 ? pintar(video, 2) || video : video;
          const codes = await nativo.detect(fuente);
          const value = String(codes[0]?.rawValue || '').trim();
          if (value) onCodigo(value);
        }
      } catch {
        /* frame sin código */
      } finally {
        ocupado = false;
        if (vivo) window.requestAnimationFrame(() => void tick());
      }
    };
    void tick();
    return { stop: () => { vivo = false; } };
  }
  return leerConZxing(video, onCodigo, acercar);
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
  const caps = capsDe(track);
  const foco = Array.isArray(caps?.focusMode) && caps.focusMode.includes('continuous');
  const exposicion = Array.isArray(caps?.exposureMode) && caps.exposureMode.includes('continuous');
  const balance = Array.isArray(caps?.whiteBalanceMode) && caps.whiteBalanceMode.includes('continuous');
  const comp = caps?.exposureCompensation;
  const brillo = comp && typeof comp === 'object' ? Math.max(Number(comp.min ?? 0), Math.min(Number(comp.max ?? 0), -0.4)) : null;
  const avanzado: MediaTrackConstraintSet = {};
  if (foco) (avanzado as { focusMode?: string }).focusMode = 'continuous';
  if (exposicion) (avanzado as { exposureMode?: string }).exposureMode = 'continuous';
  if (balance) (avanzado as { whiteBalanceMode?: string }).whiteBalanceMode = 'continuous';
  if (brillo != null && Number.isFinite(brillo)) {
    (avanzado as { exposureCompensation?: number }).exposureCompensation = brillo;
  }
  try {
    await track.applyConstraints({
      advanced: [{ ...avanzado, pointsOfInterest: [{ x: 0.5, y: 0.5 }] } as MediaTrackConstraintSet],
    });
  } catch {
    try {
      if (Object.keys(avanzado).length) await track.applyConstraints({ advanced: [avanzado] });
    } catch {
      /* el teléfono no deja fijar el foco */
    }
  }
}

/** 2× usa el zoom del lente si el teléfono lo ofrece. Si no, el visor recorta el centro. */
export async function aplicarZoom(track: MediaStreamTrack | undefined, nivel: 1 | 2) {
  if (!track) return false;
  const rango = capsDe(track)?.zoom;
  if (!rango || typeof rango !== 'object') return false;
  const min = Number(rango.min ?? 1);
  const max = Number(rango.max ?? min);
  const objetivo = nivel === 1 ? min : Math.min(max, Math.max(min * 2, Math.min(2, max)));
  if (nivel === 2 && objetivo <= min + 0.05) return false;
  try {
    await track.applyConstraints({ advanced: [{ zoom: objetivo } as MediaTrackConstraintSet] });
    await enfocarContinuo(track);
    return nivel === 2;
  } catch {
    return false;
  }
}
