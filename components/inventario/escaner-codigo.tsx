'use client';

import { useEffect, useRef, useState } from 'react';
import { triggerFeedback, prepararFeedback } from '@/lib/feedback';
import { leerVideo } from '@/lib/inventario/lector';

export function EscanerCodigo({
  onCodigo,
  onCerrar,
}: {
  onCodigo: (codigo: string) => void;
  onCerrar: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const listoRef = useRef(false);
  const onCodigoRef = useRef(onCodigo);
  const [camara, setCamara] = useState<'pidiendo' | 'live' | 'denegada'>('pidiendo');
  const [manual, setManual] = useState('');
  onCodigoRef.current = onCodigo;

  useEffect(() => {
    let cancelado = false;
    let parar: { stop: () => void } | null = null;
    const streamRef = { current: null as MediaStream | null };
    const video = videoRef.current;
    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
          audio: false,
        });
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
          parar = await leerVideo(video, (codigo) => {
            if (listoRef.current) return;
            listoRef.current = true;
            prepararFeedback();
            triggerFeedback('scan_success');
            onCodigoRef.current(codigo);
          });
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
      if (video) video.srcObject = null;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[80] bg-[#050505] text-white">
      <style>{`@keyframes escaner-linea { 0%,100%{ top: 14%; opacity: .35 } 50%{ top: 84%; opacity: 1 } }`}</style>
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" muted playsInline />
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

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-28">
        <div className="relative h-[34vh] w-[76vw] max-w-[380px] rounded-[28px] border border-white/15">
          <span className="absolute -left-px -top-px h-9 w-9 rounded-tl-[28px] border-l-[3px] border-t-[3px] border-white" />
          <span className="absolute -right-px -top-px h-9 w-9 rounded-tr-[28px] border-r-[3px] border-t-[3px] border-white" />
          <span className="absolute -bottom-px -left-px h-9 w-9 rounded-bl-[28px] border-b-[3px] border-l-[3px] border-white" />
          <span className="absolute -bottom-px -right-px h-9 w-9 rounded-br-[28px] border-b-[3px] border-r-[3px] border-white" />
          <span
            className="absolute left-5 right-5 h-[2px] rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.85)]"
            style={{ animation: 'escaner-linea 1.45s ease-in-out infinite' }}
          />
        </div>
      </div>

      <section className="absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-white/10 bg-[#0B0B0B]/92 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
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
