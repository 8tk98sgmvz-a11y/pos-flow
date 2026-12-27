import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from '@zxing/library';

const lector = self as unknown as {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage: (mensaje: unknown) => void;
};

const hints = new Map();
hints.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.QR_CODE,
  BarcodeFormat.EAN_13,
  BarcodeFormat.CODE_128,
  BarcodeFormat.UPC_A,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_E,
]);
hints.set(DecodeHintType.TRY_HARDER, false);

const reader = new MultiFormatReader();
reader.setHints(hints);

function luminancia(rgba: Uint8ClampedArray, width: number, height: number) {
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 1) {
    out[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
  }
  return out;
}

lector.onmessage = (event: MessageEvent<{ id: number; width: number; height: number; data: ArrayBuffer }>) => {
  const { id, width, height, data } = event.data;
  try {
    const rgba = new Uint8ClampedArray(data);
    const source = new RGBLuminanceSource(luminancia(rgba, width, height), width, height);
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    const texto = reader.decode(bitmap).getText()?.trim() || '';
    reader.reset();
    lector.postMessage({ id, text: texto });
  } catch {
    reader.reset();
    lector.postMessage({ id, text: '' });
  }
};
