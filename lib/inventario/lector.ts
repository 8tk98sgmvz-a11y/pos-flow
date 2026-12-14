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
  try {
    return new Ctor({ formats: [...FORMATOS] });
  } catch {
    return null;
  }
}

/** Lee el video en vivo. BarcodeDetector si el navegador lo trae; si no, ZXing. */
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
      if (vivo) window.setTimeout(() => void tick(), 140);
    };
    void tick();
    return { stop: () => { vivo = false; } };
  }

  const zxing = await import('@zxing/browser');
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
  const reader = new zxing.BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 120,
    delayBetweenScanSuccess: 400,
  });
  const controls = await reader.decodeFromVideoElement(video, (result) => {
    const value = result?.getText?.()?.trim();
    if (value) onCodigo(value);
  });
  return { stop: () => controls.stop() };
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
