'use client';

import { useEffect, useRef, useState } from 'react';
import { BotonLinterna, RuedaZoom } from '@/components/inventario/rueda-zoom';
import { triggerFeedback, prepararFeedback } from '@/lib/feedback';
import {
  abrirCamaraTrasera,
  aplicarZoom,
  enfocarContinuo,
  enfocarEn,
  factorZoomCss,
  leerVideo,
  limitarZoom,
  linterna,
  puedeLinterna,
  rangoZoom,
  ZOOM_BASE,
} from '@/lib/inventario/lector';

export function EscanerCodigo({
  onCodigo,
  onCerrar,
}: {
  onCodigo: (codigo: string) => void;
  onCerrar: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const listoRef = useRef(false);
  const onCodigoRef = useRef(onCodigo);
  const zoomRef = useRef(ZOOM_BASE);
  const zoomHwRef = useRef(false);
  const zoomMaxHwRef = useRef(ZOOM_BASE);
  const pararRef = useRef<{ stop: () => void } | null>(null);
  const hojaRef = useRef<HTMLElement>(null);
  const pellizcoRef = useRef<{ dist: number; zoom: number } | null>(null);
  const [camara, setCamara] = useState<'pidiendo' | 'live' | 'denegada'>('pidiendo');
  const [manual, setManual] = useState('');
  const [zoom, setZoom] = useState(ZOOM_BASE);
  const [zoomCss, setZoomCss] = useState(1);
  const [torchOk, setTorchOk] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [leido, setLeido] = useState(false);
  const [hojaAlto, setHojaAlto] = useState(180);
  const [foco, setFoco] = useState<{ x: number; y: number } | null>(null);
  onCodigoRef.current = onCodigo;

  useEffect(() => {
    let cancelado = false;
    let parar: { stop: () => void } | null = null;
    const video = videoRef.current;
    void (async () => {
      try {
        const stream = await abrirCamaraTrasera();
        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (video) {
          video.srcObject = stream;
          video.muted = true;
          video.playsInline = true;
          await video.play();
          if (!cancelado) setCamara('live');
          const pista = stream.getVideoTracks()[0];
          setTorchOk(puedeLinterna(pista));
          void enfocarContinuo(pista);
          const rango = rangoZoom(pista);
          if (rango) zoomMaxHwRef.current = rango.max;
          void aplicarZoom(pista, zoomRef.current).then((hw) => {
            if (cancelado) return;
            zoomHwRef.current = hw;
            setZoomCss(factorZoomCss(zoomRef.current, hw, zoomMaxHwRef.current));
          });
          parar = await leerVideo(
            video,
            (codigo) => {
              if (listoRef.current) return;
              listoRef.current = true;
              pararRef.current?.stop();
              setLeido(true);
              prepararFeedback();
              triggerFeedback('scan_success');
              onCodigoRef.current(codigo);
            },
            () => (zoomHwRef.current ? Math.max(1, zoomRef.current / Math.max(1, zoomMaxHwRef.current)) : Math.max(1, zoomRef.current)),
            { unaVez: true },
          );
          pararRef.current = parar;
        } else if (!cancelado) {
          setCamara('live');
        }
      } catch {
        if (!cancelado) setCamara('denegada');
      }
    })();
    return () => {
      cancelado = true;
      parar?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (video) video.srcObject = null;
    };
  }, []);

  useEffect(() => {
    zoomRef.current = zoom;
    const pista = streamRef.current?.getVideoTracks()[0];
    const id = window.setTimeout(() => {
      void aplicarZoom(pista, zoom).then((hw) => {
        zoomHwRef.current = hw;
        setZoomCss(factorZoomCss(zoom, hw, zoomMaxHwRef.current));
      });
    }, 30);
    return () => window.clearTimeout(id);
  }, [zoom]);

  useEffect(() => {
    const hoja = hojaRef.current;
    if (!hoja) return;
    const medir = () => setHojaAlto(Math.round(hoja.getBoundingClientRect().height));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(hoja);
    return () => ro.disconnect();
  }, []);

  function fijarZoom(siguiente: number) {
    setZoom(limitarZoom(siguiente));
  }

  function distanciaToques(toques: { [i: number]: { clientX: number; clientY: number } | undefined }) {
    const a = toques[0];
    const b = toques[1];
    if (!a || !b) return 0;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#050505] text-white"
      onTouchStart={(e) => {
        if (e.touches.length === 2) pellizcoRef.current = { dist: distanciaToques(e.touches), zoom };
      }}
      onTouchMove={(e) => {
        const pellizco = pellizcoRef.current;
        if (!pellizco || e.touches.length !== 2) return;
        const dist = distanciaToques(e.touches);
        if (pellizco.dist < 8) return;
        fijarZoom(pellizco.zoom * (dist / pellizco.dist));
      }}
      onTouchEnd={() => {
        pellizcoRef.current = null;
      }}
    >
      <style>{`
        @keyframes escaner-linea { 0%,100%{ top: 14%; opacity: .35 } 50%{ top: 84%; opacity: 1 } }
        @keyframes escaner-foco { 0%{ transform: scale(1.25); opacity: .2 } 100%{ transform: scale(1); opacity: 1 } }
      `}</style>
      <div className="absolute inset-0 overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          style={zoomCss > 1 ? { transform: `scale(${zoomCss})`, transformOrigin: 'center center' } : undefined}
          muted
          playsInline
        />
      </div>
      <div
        className="absolute inset-0"
        onPointerUp={(e) => {
          const caja = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - caja.left) / caja.width;
          const y = (e.clientY - caja.top) / caja.height;
          setFoco({ x: e.clientX, y: e.clientY });
          window.setTimeout(() => setFoco(null), 700);
          void enfocarEn(streamRef.current?.getVideoTracks()[0], x, y);
        }}
      />
      {foco ? (
        <span
          className="pointer-events-none absolute z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200"
          style={{ left: foco.x, top: foco.y, animation: 'escaner-foco 180ms ease-out' }}
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.62)_80%)]" />

      <header className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pb-6 pt-[max(0.8rem,env(safe-area-inset-top))]">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-white/55">NUEVO PRODUCTO</p>
          <p className="text-[17px] font-semibold tracking-tight">Escanear código</p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-[20px] backdrop-blur-md"
          aria-label="Cerrar escáner"
        >
          ×
        </button>
      </header>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ paddingBottom: hojaAlto + 132 }}>
        <div className={`relative h-[34vh] w-[76vw] max-w-[380px] rounded-[28px] border transition-colors duration-150 ${leido ? 'border-emerald-300/90' : 'border-white/15'}`}>
          <span className={`absolute -left-px -top-px h-9 w-9 rounded-tl-[28px] border-l-[3px] border-t-[3px] ${leido ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -right-px -top-px h-9 w-9 rounded-tr-[28px] border-r-[3px] border-t-[3px] ${leido ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -bottom-px -left-px h-9 w-9 rounded-bl-[28px] border-b-[3px] border-l-[3px] ${leido ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -bottom-px -right-px h-9 w-9 rounded-br-[28px] border-b-[3px] border-r-[3px] ${leido ? 'border-emerald-300' : 'border-white'}`} />
          <span
            className={`absolute left-5 right-5 h-[2px] rounded-full ${leido ? 'bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.95)]' : 'bg-white shadow-[0_0_16px_rgba(255,255,255,0.85)]'}`}
            style={{ animation: leido ? undefined : 'escaner-linea 1.45s ease-in-out infinite' }}
          />
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 z-20 flex items-end justify-center px-4"
        style={{ bottom: hojaAlto + 10 }}
      >
        <div className="pointer-events-auto absolute left-4">
          <BotonLinterna
            activa={torchOn}
            disponible={torchOk}
            onClick={() => {
              void linterna(streamRef.current?.getVideoTracks()[0], !torchOn).then((ok) => ok && setTorchOn((v) => !v));
            }}
          />
        </div>
        <div className="pointer-events-auto">
          <RuedaZoom valor={zoom} onChange={fijarZoom} />
        </div>
      </div>

      <section ref={hojaRef} className="absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-white/10 bg-[#0B0B0B]/92 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
        <p className="text-[13px] text-white/75">
          {camara === 'denegada'
            ? 'La cámara no está disponible. Escribe el código.'
            : camara === 'live'
              ? 'Apunta al código de barras'
              : 'Abriendo la cámara…'}
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const codigo = manual.trim();
            if (!codigo) return;
            setLeido(true);
            prepararFeedback();
            triggerFeedback('scan_success');
            onCodigo(codigo);
          }}
        >
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Código"
            className="h-12 flex-1 rounded-2xl bg-white px-3 font-mono text-[15px] text-black outline-none"
          />
          <button type="submit" className="h-12 rounded-2xl bg-white px-5 text-[14px] font-semibold text-black">
            Usar
          </button>
        </form>
      </section>
    </div>
  );
}
