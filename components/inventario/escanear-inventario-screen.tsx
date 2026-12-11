'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  aplicarStockDesdeSeries,
  buscarPorCodigo,
  listarUnidades,
  type Unidad,
} from '@/lib/imei';
import { onLive } from '@/lib/live';

type Feedback = { kind: 'ok' | 'warn' | 'err'; text: string } | null;

type ScanHit = {
  key: string;
  codigo: string;
  unidad: Unidad | null;
  at: number;
};

export function EscanearInventarioScreen() {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);

  const [codigo, setCodigo] = useState('');
  const [hits, setHits] = useState<ScanHit[]>([]);
  const [stock, setStock] = useState<Unidad[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [camaraOn, setCamaraOn] = useState(false);
  const [camaraMsg, setCamaraMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [revisando, setRevisando] = useState(false);

  const loadStock = useCallback(async () => {
    setStock(await listarUnidades());
  }, []);

  useEffect(() => {
    void loadStock();
    return onLive(() => void loadStock());
  }, [loadStock]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const stopCamara = useCallback(() => {
    if (loopRef.current != null) {
      cancelAnimationFrame(loopRef.current);
      loopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamaraOn(false);
  }, []);

  useEffect(() => () => stopCamara(), [stopCamara]);

  const registrarHit = useCallback(async (raw: string) => {
    const c = raw.trim();
    if (!c) return;
    setBusy(true);
    setFeedback({ kind: 'ok', text: 'Buscando…' });
    try {
      const unidad = await buscarPorCodigo(c);
      setHits((prev) => {
        if (prev.some((h) => h.codigo.toLowerCase() === c.toLowerCase())) {
          return prev;
        }
        return [
          {
            key: `${c}-${Date.now()}`,
            codigo: c,
            unidad,
            at: Date.now(),
          },
          ...prev,
        ];
      });
      if (unidad) {
        setFeedback({
          kind: 'ok',
          text:
            unidad.estado === 'EN_TIENDA'
              ? `En tienda · SKU ${unidad.sku}`
              : `Ya vendida · SKU ${unidad.sku}`,
        });
      } else {
        setFeedback({ kind: 'warn', text: 'Código no registrado en inventario' });
      }
      setCodigo('');
      inputRef.current?.focus();
    } catch {
      setFeedback({ kind: 'err', text: 'No se pudo consultar Neon' });
    } finally {
      setBusy(false);
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await registrarHit(codigo);
  }

  async function toggleCamara() {
    if (camaraOn) {
      stopCamara();
      setCamaraMsg('');
      inputRef.current?.focus();
      return;
    }

    setCamaraMsg('Activando cámara…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamaraOn(true);

      const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
      } }).BarcodeDetector;

      if (!Detector) {
        setCamaraMsg('Cámara lista. Tu navegador no lee códigos solos: escribe o pega el valor.');
        return;
      }

      const detector = new Detector({
        formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e'],
      });
      setCamaraMsg('Apunta al código. Se captura solo.');
      let last = '';
      const tick = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          loopRef.current = requestAnimationFrame(() => void tick());
          return;
        }
        try {
          const codes = await detector.detect(videoRef.current);
          const value = String(codes[0]?.rawValue || '').trim();
          if (value && value !== last) {
            last = value;
            await registrarHit(value);
            setTimeout(() => {
              last = '';
            }, 1600);
          }
        } catch {
          /* frame skip */
        }
        loopRef.current = requestAnimationFrame(() => void tick());
      };
      loopRef.current = requestAnimationFrame(() => void tick());
    } catch {
      setCamaraMsg('No se pudo usar la cámara. Revisa permisos.');
      stopCamara();
    }
  }

  async function confirmarRevision() {
    setRevisando(true);
    try {
      const n = await aplicarStockDesdeSeries();
      await loadStock();
      setFeedback({
        kind: 'ok',
        text:
          n === 0
            ? 'Revisión lista. Stock ya coincidía con series.'
            : `Stock actualizado en ${n} producto(s).`,
      });
    } finally {
      setRevisando(false);
    }
  }

  const enTienda = stock.filter((u) => u.estado === 'EN_TIENDA').length;
  const feedbackClass =
    feedback?.kind === 'ok'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : feedback?.kind === 'warn'
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
        : feedback?.kind === 'err'
          ? 'border-red-500/30 bg-red-500/10 text-red-300'
          : '';

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col px-5 py-6 text-foreground">
      <header className="flex items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-[12px] text-muted">
            ← Inicio
          </Link>
          <h1 className="mt-2 text-[28px] font-semibold tracking-tight">Escanear inventario</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            <span className="tabular-nums text-foreground">{hits.length}</span> escaneados en esta sesión
            <span className="mx-2 text-muted/40">·</span>
            <span className="tabular-nums">{enTienda}</span> en tienda
          </p>
        </div>
        <button
          type="button"
          onClick={() => void toggleCamara()}
          className="glass-button mt-6 h-11 shrink-0 rounded-xl px-4 text-[13px] font-medium"
        >
          {camaraOn ? 'Cerrar cámara' : 'Activar cámara'}
        </button>
      </header>

      {camaraOn ? (
        <div className="glass-card relative mt-6 overflow-hidden rounded-2xl">
          <video ref={videoRef} className="aspect-[4/3] w-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-36 w-[70%] rounded-xl border-2 border-white/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
          </div>
        </div>
      ) : null}
      {camaraMsg ? <p className="mt-3 text-[13px] text-muted">{camaraMsg}</p> : null}

      <form onSubmit={onSubmit} className="mt-8">
        <label className="block space-y-3">
          <span className="text-[13px] font-medium text-muted">Código, SKU o serie</span>
          <input
            ref={inputRef}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            disabled={busy}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Escanea o escribe aquí"
            className="glass-field h-16 w-full rounded-2xl px-5 font-mono text-[22px] tracking-wide outline-none placeholder:text-muted/50 focus:border-primary/40"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !codigo.trim()}
          className="glass-button glass-button-primary mt-4 h-12 w-full rounded-2xl text-[15px] font-medium disabled:opacity-40"
        >
          {busy ? 'Consultando…' : 'Buscar / cargar'}
        </button>
      </form>

      {feedback ? (
        <div className={`mt-4 rounded-2xl border px-4 py-3 text-[14px] ${feedbackClass}`}>
          {feedback.text}
        </div>
      ) : null}

      <section className="mt-10 flex min-h-0 flex-1 flex-col">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-[15px] font-medium text-muted">Unidades de esta sesión</h2>
          {hits.length > 0 ? (
            <button
              type="button"
              className="text-[12px] text-muted underline-offset-2 hover:underline"
              onClick={() => setHits([])}
            >
              Limpiar lista
            </button>
          ) : null}
        </div>

        <div className="space-y-3">
          {hits.length === 0 ? (
            <div className="glass-card rounded-2xl px-5 py-12 text-center">
              <p className="text-[15px] text-muted">Aún no hay escaneos.</p>
              <p className="mt-2 text-[13px] text-muted/80">
                Usa el campo grande o la cámara. El resultado aparece al instante.
              </p>
            </div>
          ) : (
            hits.map((h) => (
              <div key={h.key} className="glass-card rounded-2xl px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[16px] font-medium tracking-wide">
                      {h.codigo}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                      {h.unidad
                        ? `SKU ${h.unidad.sku} · ${h.unidad.estado === 'EN_TIENDA' ? 'En tienda' : 'Vendida'}`
                        : 'Sin registro en inventario'}
                    </p>
                  </div>
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      h.unidad?.estado === 'EN_TIENDA'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : h.unidad
                          ? 'bg-white/10 text-muted'
                          : 'bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {h.unidad?.estado === 'EN_TIENDA'
                      ? 'OK'
                      : h.unidad
                        ? 'Vendida'
                        : 'Nuevo'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="sticky bottom-4 mt-10 pb-2">
        <button
          type="button"
          disabled={revisando}
          onClick={() => void confirmarRevision()}
          className="glass-button glass-button-primary h-14 w-full rounded-2xl text-[16px] font-semibold disabled:opacity-50"
        >
          {revisando ? 'Revisando stock…' : 'Confirmar y cuadrar stock'}
        </button>
        <p className="mt-3 text-center text-[12px] text-muted">
          Sincroniza existencias con las series en Neon
        </p>
      </div>
    </div>
  );
}
