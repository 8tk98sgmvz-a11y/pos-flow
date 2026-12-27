import { svgCode128 } from '@/lib/codigos/code128';

export type FormatoEtiqueta = '50x25' | '40x30' | 'estandar';
export type TipoEtiqueta = 'barras' | 'qr';

export type DatosEtiqueta = {
  nombre: string;
  precio: number;
  codigo: string;
  tipo: TipoEtiqueta;
  formato: FormatoEtiqueta;
  copias: number;
  qr?: string;
};

const MEDIDAS: Record<FormatoEtiqueta, { w: number; h: number; nombre: number; precio: number }> = {
  '50x25': { w: 50, h: 25, nombre: 11, precio: 13 },
  '40x30': { w: 40, h: 30, nombre: 11, precio: 12 },
  estandar: { w: 70, h: 40, nombre: 14, precio: 16 },
};

const PX_MM = 8;

export function medidaEtiqueta(formato: FormatoEtiqueta) {
  return MEDIDAS[formato];
}

export function nombreFormato(formato: FormatoEtiqueta) {
  return formato === 'estandar' ? 'Estándar' : formato;
}

export function copiasValidas(copias: number) {
  return Math.min(20, Math.max(1, Math.round(copias) || 1));
}

function cargarImagen(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo dibujar el código'));
    img.src = src;
  });
}

async function imagenCodigo(datos: DatosEtiqueta) {
  if (datos.tipo === 'qr') {
    if (!datos.qr) throw new Error('El QR todavía se está generando');
    return cargarImagen(datos.qr);
  }
  const svg = svgCode128(datos.codigo);
  if (!svg) throw new Error('Ese código no se puede dibujar en barras');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    return await cargarImagen(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function recortar(ctx: CanvasRenderingContext2D, texto: string, max: number) {
  if (ctx.measureText(texto).width <= max) return texto;
  let corte = texto;
  while (corte.length > 1 && ctx.measureText(`${corte}…`).width > max) corte = corte.slice(0, -1);
  return `${corte}…`;
}

async function lienzoEtiqueta(datos: DatosEtiqueta) {
  const medida = MEDIDAS[datos.formato];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(medida.w * PX_MM);
  canvas.height = Math.round(medida.h * PX_MM);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear la etiqueta');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#111111';
  ctx.textBaseline = 'top';

  const padX = Math.round(1.6 * PX_MM);
  const padY = Math.round(1.2 * PX_MM);
  const ancho = canvas.width - padX * 2;
  ctx.font = `650 ${Math.round(medida.nombre * 1.15)}px sans-serif`;
  ctx.fillText(recortar(ctx, datos.nombre || 'Producto', ancho), padX, padY);

  const figura = await imagenCodigo(datos);
  const altoFigura = Math.round(canvas.height * 0.42);
  const yFigura = padY + Math.round(medida.nombre * 1.5);
  if (datos.tipo === 'qr') {
    const lado = Math.min(altoFigura, ancho);
    ctx.drawImage(figura, Math.round((canvas.width - lado) / 2), yFigura, lado, lado);
  } else {
    ctx.drawImage(figura, padX, yFigura, ancho, altoFigura);
  }

  ctx.font = `700 ${Math.round(medida.precio * 1.15)}px sans-serif`;
  ctx.fillText(`S/ ${Number(datos.precio || 0).toFixed(2)}`, padX, canvas.height - padY - Math.round(medida.precio * 2.1));
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillStyle = '#333333';
  ctx.fillText(recortar(ctx, datos.codigo, ancho), padX, canvas.height - padY - 12);
  return canvas;
}

function jpegDe(canvas: HTMLCanvasElement) {
  const data = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = data.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function ascii(texto: string) {
  return new TextEncoder().encode(texto);
}

function unir(partes: Uint8Array[]) {
  const total = partes.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const parte of partes) {
    out.set(parte, offset);
    offset += parte.length;
  }
  return out;
}

function pdfDesdeJpegs(paginas: { jpeg: Uint8Array; w: number; h: number; wPt: number; hPt: number }[]) {
  const objetos: Uint8Array[] = [];
  const kids = paginas.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  objetos.push(ascii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  objetos.push(ascii(`2 0 obj\n<< /Type /Pages /Count ${paginas.length} /Kids [${kids}] >>\nendobj\n`));

  paginas.forEach((pagina, i) => {
    const page = 3 + i * 3;
    const content = page + 1;
    const image = page + 2;
    const stream = `q\n${pagina.wPt.toFixed(2)} 0 0 ${pagina.hPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    objetos.push(
      ascii(
        `${page} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pagina.wPt.toFixed(2)} ${pagina.hPt.toFixed(2)}] /Contents ${content} 0 R /Resources << /XObject << /Im0 ${image} 0 R >> >> >>\nendobj\n`
      )
    );
    objetos.push(ascii(`${content} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`));
    objetos.push(
      unir([
        ascii(
          `${image} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pagina.w} /Height ${pagina.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pagina.jpeg.length} >>\nstream\n`
        ),
        pagina.jpeg,
        ascii('\nendstream\nendobj\n'),
      ])
    );
  });

  const encabezado = ascii('%PDF-1.3\n');
  const cuerpo = unir(objetos);
  const offsets = [0];
  let cursor = encabezado.length;
  for (const objeto of objetos) {
    offsets.push(cursor);
    cursor += objeto.length;
  }
  const xrefInicio = encabezado.length + cuerpo.length;
  const xref = [
    'xref',
    `0 ${objetos.length + 1}`,
    '0000000000 65535 f ',
    ...offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n `),
    'trailer',
    `<< /Size ${objetos.length + 1} /Root 1 0 R >>`,
    'startxref',
    String(xrefInicio),
    '%%EOF',
  ].join('\n');
  return new Blob([unir([encabezado, cuerpo, ascii(xref)])], { type: 'application/pdf' });
}

function archivoBase(datos: DatosEtiqueta) {
  const limpio = (datos.nombre || 'etiqueta')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `etiquetas-${limpio || 'producto'}-${datos.formato}`;
}

export async function pdfEtiquetas(datos: DatosEtiqueta) {
  const canvas = await lienzoEtiqueta(datos);
  const jpeg = jpegDe(canvas);
  const medida = MEDIDAS[datos.formato];
  const pagina = {
    jpeg,
    w: canvas.width,
    h: canvas.height,
    wPt: (medida.w * 72) / 25.4,
    hPt: (medida.h * 72) / 25.4,
  };
  const n = copiasValidas(datos.copias);
  const blob = pdfDesdeJpegs(Array.from({ length: n }, () => pagina));
  return new File([blob], `${archivoBase(datos)}.pdf`, { type: 'application/pdf' });
}

export async function pngEtiquetas(datos: DatosEtiqueta) {
  const canvas = await lienzoEtiqueta(datos);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((file) => (file ? resolve(file) : reject(new Error('No se pudo crear el PNG'))), 'image/png');
  });
  return new File([blob], `${archivoBase(datos)}.png`, { type: 'image/png' });
}

export function descargarArchivo(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function textoWhatsApp(datos: DatosEtiqueta) {
  const n = copiasValidas(datos.copias);
  return [
    'Etiquetas POS Flow',
    `Producto: ${datos.nombre || 'Producto'}`,
    `Código/SKU: ${datos.codigo}`,
    `Formato: ${datos.tipo === 'qr' ? 'QR' : 'Barras'}`,
    `Medida: ${nombreFormato(datos.formato)}`,
    `Cantidad: ${n}`,
    'Adjunto el PDF de las etiquetas.',
  ].join('\n');
}

export function enlaceWhatsApp(texto: string) {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export function puedeCompartirArchivo(file: File) {
  return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}
