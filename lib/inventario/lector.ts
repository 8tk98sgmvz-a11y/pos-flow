export const FORMATOS = ['qr_code', 'ean_13', 'code_128', 'upc_a'] as const;

export const ZOOM_MIN = 0.5;
export const ZOOM_BASE = 1;
export const ZOOM_MAX = 8;
export const ZOOM_PASOS = [0.5, 1, 2, 4, 8] as const;

const DEBOUNCE_MS = 320;

type Detector = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>>;
};

type Controles = { stop: () => void };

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

export function limitarZoom(nivel: number) {
  if (!Number.isFinite(nivel)) return ZOOM_BASE;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(nivel * 10) / 10));
}

export function zoomCercano(nivel: number) {
  let mejor: number = ZOOM_PASOS[0];
  let dist = Math.abs(nivel - mejor);
  for (const paso of ZOOM_PASOS) {
    const d = Math.abs(nivel - paso);
    if (d < dist) {
      mejor = paso;
      dist = d;
    }
  }
  return dist <= 0.12 ? mejor : limitarZoom(nivel);
}

function soportaNativo() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window;
}

function detectorNativo(): Detector | null {
  const Ctor = (
    window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
    }
  ).BarcodeDetector;
  if (!Ctor) return null;
  const listas = [[...FORMATOS], ['qr_code', 'ean_13', 'code_128'], ['qr_code']];
  for (const formats of listas) {
    try {
      return new Ctor({ formats });
    } catch {
      /* este navegador no acepta algún formato */
    }
  }
  return null;
}

/** Recorte central del visor. El zoom digital acerca el ROI. */
function cuadro(video: HTMLVideoElement, acercar: number) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const z = Math.max(1, acercar);
  const escala = Math.max(0.28, 0.74 / z);
  const alto = Math.max(0.18, 0.5 / z);
  const cw = Math.max(1, Math.floor(vw * escala));
  const ch = Math.max(1, Math.floor(vh * alto));
  return { cw, ch, sx: Math.floor((vw - cw) / 2), sy: Math.floor((vh - ch) / 2) };
}

let lienzo: HTMLCanvasElement | null = null;

function pintar(video: HTMLVideoElement, acercar: number) {
  if (!lienzo) lienzo = document.createElement('canvas');
  const canvas = lienzo;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || video.readyState < 2 || video.videoWidth < 1) return null;
  const { cw, ch, sx, sy } = cuadro(video, acercar);
  const dw = acercar >= 2 ? 720 : 560;
  const dh = Math.max(1, Math.round((dw * ch) / cw));
  if (canvas.width !== dw) canvas.width = dw;
  if (canvas.height !== dh) canvas.height = dh;
  ctx.drawImage(video, sx, sy, cw, ch, 0, 0, dw, dh);
  return canvas;
}

function siguienteCuadro(video: HTMLVideoElement, seguir: () => void) {
  const conFrame = video as HTMLVideoElement & {
    requestVideoFrameCallback?: (cb: () => void) => number;
  };
  if (typeof conFrame.requestVideoFrameCallback === 'function') {
    conFrame.requestVideoFrameCallback(() => seguir());
    return;
  }
  window.requestAnimationFrame(() => seguir());
}

let worker: Worker | null = null;
let workerSeq = 0;
const workerPendiente = new Map<number, (texto: string) => void>();

function obtenerWorker() {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./lector.worker.ts', import.meta.url));
    worker.onmessage = (event: MessageEvent<{ id: number; text: string }>) => {
      const resolver = workerPendiente.get(event.data.id);
      workerPendiente.delete(event.data.id);
      resolver?.(event.data.text || '');
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
    };
    return worker;
  } catch {
    worker = null;
    return null;
  }
}

async function leerConZxingCanvas(canvas: HTMLCanvasElement) {
  const { BrowserMultiFormatReader } = await import('@zxing/browser');
  const { DecodeHintType, BarcodeFormat } = await import('@zxing/library');
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.QR_CODE,
    BarcodeFormat.EAN_13,
    BarcodeFormat.CODE_128,
    BarcodeFormat.UPC_A,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_E,
  ]);
  const reader = new BrowserMultiFormatReader(hints);
  try {
    return reader.decodeFromCanvas(canvas).getText()?.trim() || '';
  } catch {
    return '';
  }
}

function leerConWorker(canvas: HTMLCanvasElement) {
  const activo = obtenerWorker();
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!activo || !ctx) return leerConZxingCanvas(canvas);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const id = ++workerSeq;
  return new Promise<string>((resolve) => {
    const timer = window.setTimeout(() => {
      workerPendiente.delete(id);
      resolve('');
    }, 180);
    workerPendiente.set(id, (texto) => {
      window.clearTimeout(timer);
      resolve(texto);
    });
    const copia = frame.data.slice();
    activo.postMessage({ id, width: canvas.width, height: canvas.height, data: copia.buffer }, [copia.buffer]);
  });
}

async function detectar(nativo: Detector | null, canvas: HTMLCanvasElement) {
  if (nativo) {
    try {
      const codes = await nativo.detect(canvas);
      return String(codes[0]?.rawValue || '').trim();
    } catch {
      return '';
    }
  }
  return leerConWorker(canvas);
}

/** Lee el video en vivo. BarcodeDetector si existe; si no, ZXing en worker. */
export async function leerVideo(
  video: HTMLVideoElement,
  onCodigo: (codigo: string) => void,
  acercar: () => number = () => 1,
  opciones: { unaVez?: boolean } = {},
): Promise<Controles> {
  const nativo = soportaNativo() ? detectorNativo() : null;
  let vivo = true;
  let ocupado = false;
  let ultimoTiempo = -1;
  let ultimoCodigo = '';
  let ultimoMs = 0;

  const tick = async () => {
    if (!vivo || ocupado) return;
    ocupado = true;
    try {
      if (video.readyState >= 2 && video.currentTime !== ultimoTiempo) {
        ultimoTiempo = video.currentTime;
        const canvas = pintar(video, acercar());
        if (canvas) {
          const value = await detectar(nativo, canvas);
          if (value && vivo) {
            const ahora = Date.now();
            if (value !== ultimoCodigo || ahora - ultimoMs >= DEBOUNCE_MS) {
              ultimoCodigo = value;
              ultimoMs = ahora;
              onCodigo(value);
              if (opciones.unaVez) {
                vivo = false;
                return;
              }
            }
          }
        }
      }
    } catch {
      /* frame sin código */
    } finally {
      ocupado = false;
      if (vivo) siguienteCuadro(video, () => void tick());
    }
  };

  siguienteCuadro(video, () => void tick());
  return {
    stop: () => {
      vivo = false;
    },
  };
}

export async function abrirCamaraTrasera() {
  const intentos: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30, max: 30 },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    },
    { video: { facingMode: { ideal: 'environment' } }, audio: false },
    { video: true, audio: false },
  ];
  let ultimo: unknown;
  for (const opts of intentos) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(opts);
      const pista = stream.getVideoTracks()[0];
      await enfocarContinuo(pista);
      return stream;
    } catch (e) {
      ultimo = e;
    }
  }
  throw ultimo instanceof Error ? ultimo : new Error('No se pudo abrir la cámara');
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
  const avanzado: MediaTrackConstraintSet = {};
  if (foco) (avanzado as { focusMode?: string }).focusMode = 'continuous';
  if (exposicion) (avanzado as { exposureMode?: string }).exposureMode = 'continuous';
  if (balance) (avanzado as { whiteBalanceMode?: string }).whiteBalanceMode = 'continuous';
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

export async function enfocarEn(track: MediaStreamTrack | undefined, x: number, y: number) {
  if (!track) return;
  const px = Math.min(1, Math.max(0, x));
  const py = Math.min(1, Math.max(0, y));
  try {
    await track.applyConstraints({
      advanced: [{ pointsOfInterest: [{ x: px, y: py }] } as MediaTrackConstraintSet],
    });
  } catch {
    /* el teléfono no deja enfocar en un punto */
  }
  await enfocarContinuo(track);
}

export function rangoZoom(track: MediaStreamTrack | undefined) {
  const rango = capsDe(track)?.zoom;
  if (!rango || typeof rango !== 'object') return null;
  const min = Number(rango.min ?? 1);
  const max = Number(rango.max ?? min);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min + 0.05) return null;
  return { min, max };
}

export function zoomHardwareDisponible(track: MediaStreamTrack | undefined) {
  return Boolean(rangoZoom(track));
}

export function factorZoomCss(nivel: number, hw: boolean, hwMax = ZOOM_MAX) {
  if (!hw) return Math.max(1, nivel);
  if (nivel > hwMax) return nivel / hwMax;
  return 1;
}

/** Zoom real del lente. Si el navegador no lo expone, el visor recorta y escala. */
export async function aplicarZoom(track: MediaStreamTrack | undefined, nivel: number) {
  if (!track) return false;
  const rango = rangoZoom(track);
  if (!rango) return false;
  const z = limitarZoom(nivel);
  const objetivo = Math.min(rango.max, Math.max(rango.min, z < rango.min ? rango.min : z));
  try {
    await track.applyConstraints({ advanced: [{ zoom: objetivo } as MediaTrackConstraintSet] });
    return true;
  } catch {
    return false;
  }
}
