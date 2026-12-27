'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  copiasValidas,
  descargarArchivo,
  enlaceWhatsApp,
  pdfEtiquetas,
  pngEtiquetas,
  puedeCompartirArchivo,
  textoWhatsApp,
  type DatosEtiqueta,
} from '@/lib/codigos/archivo-etiqueta';
import { svgCode128 } from '@/lib/codigos/code128';
import { codigoUnico } from '@/lib/codigos/unico';
import { cargarProductos, guardarProducto } from '@/lib/pos/productos';
import type { ProductoPos } from '@/lib/pos/tipos';

const FORMATOS = {
  '50x25': { w: '50mm', h: '25mm', nombre: '11px', precio: '13px' },
  '40x30': { w: '40mm', h: '30mm', nombre: '11px', precio: '12px' },
  estandar: { w: '70mm', h: '40mm', nombre: '14px', precio: '16px' },
} as const;

export function CodigosScreen() {
  const [productos, setProductos] = useState<ProductoPos[]>([]);
  const [q, setQ] = useState('');
  const [id, setId] = useState('');
  const [libre, setLibre] = useState('');
  const [tipo, setTipo] = useState<'barras' | 'qr'>('barras');
  const [formato, setFormato] = useState<keyof typeof FORMATOS>('50x25');
  const [copias, setCopias] = useState(1);
  const [aviso, setAviso] = useState('');
  const [qr, setQr] = useState('');
  const [listo, setListo] = useState(false);
  const pdfRef = useRef<File | null>(null);
  const pngRef = useRef<File | null>(null);

  useEffect(() => {
    void cargarProductos().then(setProductos);
  }, []);

  const producto = productos.find((p) => p.id === id) || null;
  const codigo = (producto?.barcode || producto?.sku || libre).trim();
  const nombre = producto?.nombre || 'Producto';
  const precio = Number(producto?.precio || 0);
  const visibles = useMemo(() => {
    const s = q.trim().toLowerCase();
    const base = s ? productos.filter((p) => `${p.nombre} ${p.sku} ${p.barcode || ''}`.toLowerCase().includes(s)) : productos;
    return base.slice(0, 12);
  }, [productos, q]);

  useEffect(() => {
    if (tipo !== 'qr' || !codigo) {
      setQr('');
      return;
    }
    let vivo = true;
    void import('qrcode').then((mod) =>
      mod.default.toDataURL(codigo, { margin: 0, width: 180 }).then((url) => {
        if (vivo) setQr(url);
      })
    );
    return () => {
      vivo = false;
    };
  }, [tipo, codigo]);

  const datos: DatosEtiqueta = {
    nombre,
    precio,
    codigo,
    tipo,
    formato,
    copias: copiasValidas(copias),
    qr,
  };

  useEffect(() => {
    pdfRef.current = null;
    pngRef.current = null;
    setListo(false);
    if (!codigo || (tipo === 'qr' && !qr)) return;
    let vivo = true;
    void Promise.all([pdfEtiquetas(datos), pngEtiquetas(datos)])
      .then(([pdf, png]) => {
        if (!vivo) return;
        pdfRef.current = pdf;
        pngRef.current = png;
        setListo(true);
      })
      .catch(() => {
        if (vivo) setAviso('No se pudo preparar el archivo');
      });
    return () => {
      vivo = false;
    };
    // datos cambia con estos campos; se rearma el PDF al vuelo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo, nombre, precio, tipo, formato, copias, qr]);

  function generar() {
    if (!producto) {
      setLibre(codigoUnico(new Set(productos.map((p) => p.barcode || p.sku))));
      return;
    }
    const usado = new Set(productos.map((p) => String(p.barcode || p.sku || '')));
    const nuevo = codigoUnico(usado);
    const next = { ...producto, barcode: nuevo, sku: producto.sku.trim() || nuevo };
    setProductos((prev) => prev.map((p) => (p.id === producto.id ? next : p)));
    void guardarProducto(next);
    setAviso('Código asignado');
  }

  function imprimir() {
    if (!codigo) return;
    const tam = FORMATOS[formato];
    const figura = tipo === 'qr' && qr ? `<img src="${qr}" alt=""/>` : svgCode128(codigo);
    const n = Math.min(20, Math.max(1, copias));
    const w = window.open('', 'etiquetas', 'width=420,height=720');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Etiquetas</title>
      <style>
        @page { size: ${tam.w} ${tam.h}; margin: 1.5mm; }
        body { margin: 0; font-family: sans-serif; color: #111; }
        .eti { width: ${tam.w}; height: ${tam.h}; box-sizing: border-box; padding: 1mm 1.5mm; page-break-after: always; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
        .nom { font-size: ${tam.nombre}; font-weight: 650; line-height: 1.15; }
        .pre { font-size: ${tam.precio}; font-weight: 700; font-variant-numeric: tabular-nums; }
        .cod { font-size: 9px; letter-spacing: 0.04em; }
        svg, img { display: block; width: 100%; height: 42%; }
      </style></head><body>
      ${Array.from({ length: n }, () => `<section class="eti"><div class="nom">${esc(nombre)}</div><div>${figura}</div><div class="pre">S/ ${precio.toFixed(2)}</div><div class="cod">${esc(codigo)}</div></section>`).join('')}
      </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  }

  function descargarPdf() {
    const file = pdfRef.current;
    if (!file) {
      setAviso('Preparando el PDF…');
      return;
    }
    descargarArchivo(file);
    setAviso('PDF descargado');
  }

  function enviarWhatsApp() {
    const pdf = pdfRef.current;
    const png = pngRef.current;
    if (!pdf) {
      setAviso('Preparando el PDF…');
      return;
    }
    const texto = textoWhatsApp(datos);
    const archivo = puedeCompartirArchivo(pdf) ? pdf : png && puedeCompartirArchivo(png) ? png : null;
    if (archivo && typeof navigator.share === 'function') {
      void navigator
        .share({ files: [archivo], title: `Etiquetas ${nombre}`, text: texto })
        .then(() => setAviso('Etiqueta lista para enviar'))
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          descargarArchivo(pdf);
          window.open(enlaceWhatsApp(texto), '_blank', 'noopener,noreferrer');
          setAviso('PDF descargado. Adjúntalo en WhatsApp.');
        });
      return;
    }
    descargarArchivo(pdf);
    window.open(enlaceWhatsApp(texto), '_blank', 'noopener,noreferrer');
    setAviso('PDF descargado. Adjúntalo en WhatsApp.');
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <p className="text-[13px] text-[#616161]">Genera un código y deja la etiqueta lista para imprimir.</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar producto"
        className="h-12 w-full rounded-xl border border-[#E3E3E3] bg-white px-3 text-[15px]"
      />
      <div className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
        {visibles.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setId(p.id);
              setLibre('');
            }}
            className={`flex h-12 w-full items-center justify-between gap-2 px-3 text-left ${id === p.id ? 'bg-[#F6F6F7]' : ''}`}
          >
            <span className="truncate text-[14px]">{p.nombre}</span>
            <span className="shrink-0 text-[12px] text-[#616161]">{p.barcode || p.sku || 'Sin código'}</span>
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-[#E3E3E3] bg-white p-4">
        <p className="text-[15px] font-semibold">{nombre}</p>
        <p className="mt-1 text-[22px] font-semibold tabular-nums">S/ {precio.toFixed(2)}</p>
        <p className="mt-1 font-mono text-[13px] text-[#616161]">{codigo || 'Sin código'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={generar} className="h-11 rounded-xl bg-[#1A1A1A] px-3 text-[13px] font-semibold text-white">
            Generar código
          </button>
          <button
            type="button"
            onClick={() => setTipo('barras')}
            className={`h-11 rounded-xl px-3 text-[13px] ${tipo === 'barras' ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
          >
            Barras
          </button>
          <button
            type="button"
            onClick={() => setTipo('qr')}
            className={`h-11 rounded-xl px-3 text-[13px] ${tipo === 'qr' ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
          >
            QR
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(FORMATOS) as (keyof typeof FORMATOS)[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFormato(key)}
              className={`h-10 rounded-xl px-3 text-[12px] ${formato === key ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
            >
              {key === 'estandar' ? 'Estándar' : key}
            </button>
          ))}
          <input
            type="number"
            min={1}
            max={20}
            value={copias}
            onChange={(e) => setCopias(Number(e.target.value) || 1)}
            className="h-10 w-16 rounded-xl border border-[#E3E3E3] px-2 text-center tabular-nums"
            aria-label="Copias"
          />
        </div>
        <div className="mt-4 flex h-24 items-center justify-center rounded-xl bg-[#F6F6F7] p-2">
          {tipo === 'qr' && qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="" className="h-full" />
          ) : codigo ? (
            <div className="h-14 w-full" dangerouslySetInnerHTML={{ __html: svgCode128(codigo) }} />
          ) : (
            <span className="text-[12px] text-[#616161]">Elige un producto o genera un código</span>
          )}
        </div>
        {aviso ? <p className="mt-2 text-[12px] text-[#616161]">{aviso}</p> : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!codigo || !listo}
            onClick={descargarPdf}
            className="h-11 rounded-xl bg-[#F1F2F4] px-2 text-[12px] font-semibold text-[#1A1A1A] disabled:opacity-40"
          >
            Descargar PDF
          </button>
          <button
            type="button"
            disabled={!codigo || !listo}
            onClick={enviarWhatsApp}
            className="h-11 rounded-xl bg-[#1A1A1A] px-2 text-[12px] font-semibold text-white disabled:opacity-40"
          >
            Enviar por WhatsApp
          </button>
        </div>
        <button
          type="button"
          disabled={!codigo}
          onClick={imprimir}
          className="mt-2 h-12 w-full rounded-xl bg-[#1A1A1A] text-[15px] font-semibold text-white disabled:opacity-40"
        >
          Imprimir etiquetas
        </button>
      </div>
    </div>
  );
}

function esc(value: string) {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch);
}
