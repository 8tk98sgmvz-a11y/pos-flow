'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CanalGasto } from '@/lib/caja';
import { CUENTAS_BANCO, type CuentaBanco } from '@/lib/cuentas-banco';
import { triggerFeedback } from '@/lib/feedback';
import {
  completarParse,
  CUENTAS_TRANSFER_CHIP,
  desdeCents,
  fastFinanceParser,
  lineaVistaPrevia,
  MONTOS_RAPIDOS,
  puedeAutoAsentar,
  type CuentaTransfer,
  type FastFinanceParse,
} from '@/lib/flujo/fast-finance-parser';
import {
  aplicarResultados,
  bufferVacio,
  cerrarSesion,
  type BufferVoz,
} from '@/lib/flujo/transcripcion';
import type { MovimientoVoz } from '@/lib/flujo/interpretar-voz';
import { TIPOS_MOV, type TipoMovUi } from '@/lib/flujo/naturaleza';
import {
  postJournalEntry,
  postTransferEntry,
  revertirJournalEntry,
  type JournalPosted,
} from '@/lib/flujo/post-journal-entry';
import { RobotIcon } from './RobotIcon';

const SILENCIO_MS = 1400;
const DESHACER_MS = 5000;
const VISTA_MS = 400;
const VOZ_RMS = 0.028;

type SpeechAlt = { transcript: string };
type SpeechItem = ArrayLike<SpeechAlt> & { isFinal?: boolean };
type SpeechResult = { results: ArrayLike<SpeechItem>; resultIndex?: number };
type SpeechError = { error: string };
type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((ev: SpeechResult) => void) | null;
  onerror: ((ev: SpeechError) => void) | null;
  onend: (() => void) | null;
};
type SpeechCtor = new () => SpeechRec;

type Fase = 'reposo' | 'escucha' | 'vista' | 'chips' | 'permiso' | 'error';

type ToastVoz = {
  texto: string;
  posted: JournalPosted;
  hasta: number;
};

function motorVoz(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function rmsDe(buf: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / buf.length);
}

export function SiriVoiceOrb({ onHandoff }: { onHandoff?: (voz: MovimientoVoz) => void }) {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>('reposo');
  const [parcial, setParcial] = useState('');
  const [aviso, setAviso] = useState('');
  const [parse, setParse] = useState<FastFinanceParse | null>(null);
  const [toast, setToast] = useState<ToastVoz | null>(null);
  const [ahora, setAhora] = useState(Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef(0);
  const faseRef = useRef<Fase>('reposo');
  const textoRef = useRef('');
  const bufferRef = useRef<BufferVoz>(bufferVacio());
  const vistaTimerRef = useRef(0);
  const ultimaVozRef = useRef(0);
  const silencioArmadoRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const vueloRef = useRef<JournalPosted | null>(null);
  const postedRef = useRef<JournalPosted | null>(null);
  const cerrarEscuchaRef = useRef<(motivo: 'manual' | 'silencio' | 'cancelar') => void>(() => {});

  faseRef.current = fase;

  const pintarOnda = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const freq = new Uint8Array(analyser.frequencyBinCount);
    const time = new Uint8Array(analyser.fftSize);
    analyser.getByteFrequencyData(freq);
    analyser.getByteTimeDomainData(time);
    const rms = rmsDe(time);
    if (rms >= VOZ_RMS) {
      ultimaVozRef.current = Date.now();
      silencioArmadoRef.current = true;
    }

    const barras = 28;
    const gap = 3;
    const bw = Math.max(2, (w - gap * (barras - 1)) / barras);
    const mid = h / 2;
    for (let i = 0; i < barras; i += 1) {
      const sample = freq[Math.floor((i / barras) * freq.length)] || 0;
      const amp = Math.max(3, (sample / 255) * (h * 0.86));
      const x = i * (bw + gap);
      const g = ctx.createLinearGradient(0, mid - amp / 2, 0, mid + amp / 2);
      g.addColorStop(0, 'rgba(90, 200, 250, 0.95)');
      g.addColorStop(0.5, 'rgba(88, 86, 214, 0.95)');
      g.addColorStop(1, 'rgba(255, 55, 95, 0.9)');
      ctx.fillStyle = g;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, mid - amp / 2, bw, amp, 99);
      else ctx.rect(x, mid - amp / 2, bw, amp);
      ctx.fill();
    }

    if (
      faseRef.current === 'escucha' &&
      textoRef.current.trim() &&
      silencioArmadoRef.current &&
      Date.now() - ultimaVozRef.current >= SILENCIO_MS
    ) {
      cerrarEscuchaRef.current('silencio');
      return;
    }
    rafRef.current = window.requestAnimationFrame(pintarOnda);
  }, []);

  const soltarAudio = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    analyserRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioRef.current) {
      void audioRef.current.close().catch(() => {});
      audioRef.current = null;
    }
  }, []);

  const detenerMotor = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort?.();
      rec.stop();
    } catch {
      /* ignore */
    }
  }, []);

  const publicar = useCallback(async (actual: FastFinanceParse) => {
    if (actual.montoCents == null) return;
    if (actual.intent === 'TRANSFER') {
      if (!actual.fromAccountId || !actual.toAccountId || actual.fromAccountId === actual.toAccountId) return;
    } else if (!actual.tipo || !actual.cuenta) {
      return;
    }
    const monto = desdeCents(actual.montoCents);
    const linea = lineaVistaPrevia({ ...actual, monto, montoCents: actual.montoCents });
    if (!linea.includes(`S/ ${monto.toFixed(2)}`)) {
      setFase('chips');
      setParse({ ...actual, monto: null, montoCents: null, missing_fields: ['amount', ...actual.missing_fields.filter((f) => f !== 'amount')] });
      setAviso('El monto no coincide. Elige el importe.');
      return;
    }

    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    const tipoCaja = actual.tipo === 'entrada' ? 'ingreso' : 'gasto';
    const stub: JournalPosted =
      actual.intent === 'TRANSFER'
        ? {
            id: `xfer-voz-${Date.now()}`,
            tipo: 'gasto',
            monto,
            canal: actual.fromAccountId === 'POR_LIQUIDAR' ? 'POR_LIQUIDAR' : actual.fromAccountId || 'EFECTIVO',
            descripcion: actual.concepto,
            createdAt: new Date().toISOString(),
            naturaleza: 'salida',
            transferGroupId: '',
          }
        : {
            id: `${tipoCaja === 'gasto' ? 'g' : 'in'}-voz-${Date.now()}`,
            tipo: tipoCaja,
            monto,
            canal: actual.cuenta as CanalGasto,
            descripcion: actual.concepto,
            createdAt: new Date().toISOString(),
            naturaleza: actual.tipo as TipoMovUi,
          };
    if (stub.transferGroupId === '') stub.transferGroupId = stub.id;
    vueloRef.current = stub;
    setFase('reposo');
    setParcial('');
    setParse(null);
    setAviso('');

    try {
      const posted =
        actual.intent === 'TRANSFER'
          ? await postTransferEntry({
              amount: monto,
              fromAccountId: actual.fromAccountId as CuentaTransfer,
              toAccountId: actual.toAccountId as CuentaTransfer,
              scope: actual.scope,
              feeAmount: actual.feeAmount,
              descripcion: actual.concepto,
              rawTranscript: actual.raw_transcript,
              id: stub.id,
              signal: abort.signal,
            })
          : await postJournalEntry({
              tipo: actual.tipo as TipoMovUi,
              monto,
              cuenta: actual.cuenta as CanalGasto,
              nota: actual.concepto,
              ambito: actual.ambito,
              rawTranscript: actual.raw_transcript,
              id: stub.id,
              signal: abort.signal,
            });
      vueloRef.current = null;
      if (abort.signal.aborted) return;
      if (posted.monto !== monto) {
        await revertirJournalEntry(posted).catch(() => {});
        setFase('error');
        setAviso('El monto asentado no coincide con la vista previa.');
        return;
      }
      postedRef.current = posted;
      triggerFeedback('voice_commit');
      setToast({
        texto: linea,
        posted,
        hasta: Date.now() + DESHACER_MS,
      });
    } catch (error) {
      vueloRef.current = null;
      if (abort.signal.aborted) return;
      setFase('error');
      setAviso(error instanceof Error ? error.message : 'No se pudo registrar.');
    }
  }, []);

  const ejecutarParse = useCallback(
    (actual: FastFinanceParse) => {
      window.clearTimeout(vistaTimerRef.current);
      const linea = lineaVistaPrevia(actual);
      setParse(actual);
      setParcial(linea);
      const incompleto =
        actual.intent === 'TRANSFER'
          ? !puedeAutoAsentar(actual) || actual.montoCents == null || !actual.fromAccountId || !actual.toAccountId
          : !puedeAutoAsentar(actual) || !actual.tipo || !actual.cuenta || actual.montoCents == null;
      if (incompleto) {
        setFase('chips');
        setAviso(
          actual.fiado
            ? 'El fiado no entra a caja. Elige cómo seguir.'
            : actual.missing_fields.includes('amount')
              ? 'Confirma el monto antes de registrar.'
              : actual.intent === 'TRANSFER'
                ? 'Elige origen y destino. No se abre el formulario vacío.'
                : 'Falta un dato. Tócalo aquí.'
        );
        return;
      }

      faseRef.current = 'vista';
      setFase('vista');
      setAviso(linea);
      vistaTimerRef.current = window.setTimeout(() => {
        if (faseRef.current !== 'vista') return;
        void publicar(actual);
      }, VISTA_MS);
    },
    [publicar]
  );

  const cerrarEscucha = useCallback(
    (motivo: 'manual' | 'silencio' | 'cancelar') => {
      if (faseRef.current !== 'escucha') return;
      detenerMotor();
      soltarAudio();
      const texto = cerrarSesion(bufferRef.current).trim() || textoRef.current.trim();
      textoRef.current = texto;
      if (motivo === 'cancelar' || !texto) {
        setFase(motivo === 'cancelar' ? 'reposo' : 'error');
        setAviso(motivo === 'cancelar' ? '' : 'No escuché nada. Toca el orbe y vuelve a hablar.');
        setParcial('');
        return;
      }
      const leido = fastFinanceParser(texto);
      setParcial(texto);
      ejecutarParse(leido);
    },
    [detenerMotor, ejecutarParse, soltarAudio]
  );
  cerrarEscuchaRef.current = cerrarEscucha;

  const arrancarMotor = useCallback(() => {
    const Ctor = motorVoz();
    if (!Ctor) {
      setFase('error');
      setAviso('Este navegador no transcribe voz. En iPhone usa Safari.');
      return;
    }
    const rec = new Ctor();
    rec.lang = 'es-PE';
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const texto = aplicarResultados(bufferRef.current, ev.results).trim();
      if (!texto) return;
      textoRef.current = texto;
      setParcial(texto);
      ultimaVozRef.current = Date.now();
      silencioArmadoRef.current = true;
    };
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        detenerMotor();
        soltarAudio();
        setFase('permiso');
        setAviso('El micrófono está bloqueado. Actívalo en Ajustes de Safari para registrar por voz.');
        return;
      }
      if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
        setAviso('No se pudo escuchar. Sigue hablando o toca Ejecutar.');
      }
    };
    rec.onend = () => {
      if (faseRef.current !== 'escucha' || recRef.current !== rec) return;
      const texto = cerrarSesion(bufferRef.current).trim();
      if (texto) {
        textoRef.current = texto;
        setParcial(texto);
      }
      try {
        rec.start();
      } catch {
        /* iOS a veces cierra el motor al pausar */
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setFase('error');
      setAviso('No se pudo abrir el micrófono.');
    }
  }, [detenerMotor, soltarAudio]);

  const empezar = useCallback(async () => {
    abortRef.current?.abort();
    const previo = vueloRef.current;
    vueloRef.current = null;
    if (previo) void revertirJournalEntry(previo).catch(() => {});
    abortRef.current = new AbortController();
    detenerMotor();
    soltarAudio();

    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      try {
        const audio = new AC();
        audioRef.current = audio;
        if (audio.state === 'suspended') void audio.resume();
      } catch {
        /* Safari puede bloquear un segundo contexto */
      }
    }
    window.clearTimeout(vistaTimerRef.current);
    bufferRef.current = bufferVacio();
    textoRef.current = '';
    setParcial('');
    setParse(null);
    setAviso('');
    faseRef.current = 'escucha';
    setFase('escucha');
    ultimaVozRef.current = Date.now();
    silencioArmadoRef.current = false;
    arrancarMotor();

    if (!navigator.mediaDevices?.getUserMedia) {
      setFase('error');
      setAviso('Este navegador no abre el micrófono.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (faseRef.current !== 'escucha') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const audio = audioRef.current;
      if (!audio) {
        setFase('error');
        setAviso('Este navegador no analiza el audio.');
        return;
      }
      if (audio.state === 'suspended') await audio.resume();
      const source = audio.createMediaStreamSource(stream);
      const analyser = audio.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyserRef.current = analyser;
      rafRef.current = window.requestAnimationFrame(pintarOnda);
    } catch (error) {
      const nombre = error instanceof DOMException ? error.name : '';
      soltarAudio();
      if (nombre === 'NotAllowedError' || nombre === 'PermissionDeniedError') {
        setFase('permiso');
        setAviso('El micrófono está bloqueado. Actívalo en Ajustes de Safari para registrar por voz.');
        return;
      }
      setFase('error');
      setAviso('No se pudo abrir el micrófono.');
    }
  }, [arrancarMotor, detenerMotor, pintarOnda, soltarAudio]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      window.clearTimeout(vistaTimerRef.current);
      detenerMotor();
      soltarAudio();
    };
  }, [detenerMotor, soltarAudio]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setInterval(() => setAhora(Date.now()), 200);
    const fin = window.setTimeout(() => setToast(null), Math.max(0, toast.hasta - Date.now()));
    return () => {
      window.clearInterval(id);
      window.clearTimeout(fin);
    };
  }, [toast]);

  const elegirTipo = (tipo: TipoMovUi) => {
    if (!parse) return;
    ejecutarParse(completarParse(parse, { tipo, fiado: false }));
  };

  const elegirCuenta = (cuenta: CuentaBanco) => {
    if (!parse) return;
    ejecutarParse(completarParse(parse, { cuenta, fiado: false }));
  };

  const elegirOrigen = (fromAccountId: CuentaTransfer) => {
    if (!parse) return;
    ejecutarParse(completarParse(parse, { fromAccountId }));
  };

  const elegirDestino = (toAccountId: CuentaTransfer) => {
    if (!parse) return;
    ejecutarParse(completarParse(parse, { toAccountId }));
  };

  const elegirMonto = (monto: number) => {
    if (!parse) return;
    ejecutarParse(completarParse(parse, { monto, fiado: false }));
  };

  const abrirFormulario = () => {
    if (!parse || !onHandoff) return;
    onHandoff({
      tipo: parse.tipo,
      monto: parse.montoCents == null ? null : desdeCents(parse.montoCents),
      cuenta: parse.cuenta,
      nota: parse.concepto,
      texto: parse.raw_transcript,
    });
    faseRef.current = 'reposo';
    setFase('reposo');
    setParse(null);
    setAviso('');
    setParcial('');
  };

  const deshacer = async () => {
    if (!toast) return;
    const posted = toast.posted;
    setToast(null);
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    try {
      await revertirJournalEntry(posted, abort.signal);
      triggerFeedback('voice_commit');
    } catch (error) {
      if (abort.signal.aborted) return;
      setFase('error');
      setAviso(error instanceof Error ? error.message : 'No se pudo deshacer.');
    }
  };

  const activo = fase !== 'reposo';
  const restante = toast ? Math.max(0, Math.ceil((toast.hasta - ahora) / 1000)) : 0;
  const faltaMonto = Boolean(parse && parse.missing_fields.includes('amount'));
  const esTransfer = parse?.intent === 'TRANSFER';
  const faltaTipo = Boolean(
    parse && !esTransfer && !faltaMonto && (!parse.tipo || parse.risk_flags.includes('ambiguedad_tipo') || parse.fiado)
  );
  const faltaCuenta = Boolean(
    parse && !esTransfer && !faltaMonto && !faltaTipo && (!parse.cuenta || parse.risk_flags.includes('ambiguedad_cuenta'))
  );
  const faltaOrigen = Boolean(parse && esTransfer && !faltaMonto && !parse.fromAccountId);
  const faltaDestino = Boolean(
    parse && esTransfer && !faltaMonto && parse.fromAccountId && (!parse.toAccountId || parse.toAccountId === parse.fromAccountId)
  );
  const montosChip = parse?.candidatosMonto.length ? parse.candidatosMonto : MONTOS_RAPIDOS;

  return (
    <>
      <div className="siri-orb-dock pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3">
        <div className={`siri-orb pointer-events-auto ${activo ? 'siri-orb-activo' : ''}`}>
          {!activo ? (
            <button
              type="button"
              aria-label="Registrar movimiento con voz"
              onClick={() => void empezar()}
              className="siri-orb-reposo"
            >
              <RobotIcon className="h-5 w-5" />
              <span>Voz</span>
            </button>
          ) : (
            <div className="siri-orb-barra">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 flex-1 text-[13px] leading-snug text-[#1A1A1A]">
                  {fase === 'escucha'
                    ? parcial || 'Escuchando…'
                    : fase === 'permiso'
                      ? 'Micrófono bloqueado'
                      : fase === 'vista' || fase === 'chips'
                        ? parcial || 'Confirma el movimiento'
                        : parcial || (fase === 'error' ? 'No se pudo registrar' : 'Listo')}
                </p>
                <button
                  type="button"
                  aria-label="Cerrar voz"
                  onClick={() => {
                    if (fase === 'escucha') cerrarEscucha('cancelar');
                    else {
                      window.clearTimeout(vistaTimerRef.current);
                      faseRef.current = 'reposo';
                      setFase('reposo');
                      setAviso('');
                      setParse(null);
                    }
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#616161]"
                >
                  ×
                </button>
              </div>

              {fase === 'escucha' ? (
                <canvas ref={canvasRef} className="mt-2 h-9 w-full" aria-hidden />
              ) : null}

              {aviso && fase !== 'escucha' ? (
                <p className="mt-2 text-[12px] leading-snug text-[#616161]">{aviso}</p>
              ) : null}

              {fase === 'chips' && faltaMonto ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {montosChip.map((monto) => (
                    <button key={monto} type="button" className="siri-chip" onClick={() => elegirMonto(monto)}>
                      S/ {monto.toFixed(2)}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'chips' && parse?.fiado ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={() => router.push('/pos')}>
                    Ir al POS
                  </button>
                  <button
                    type="button"
                    className="siri-chip"
                    onClick={() => parse && ejecutarParse(completarParse(parse, { fiado: false }))}
                  >
                    Es un movimiento
                  </button>
                </div>
              ) : null}

              {fase === 'chips' && faltaTipo && !parse?.fiado ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {TIPOS_MOV.map((tipo) => (
                    <button key={tipo.id} type="button" className="siri-chip" onClick={() => elegirTipo(tipo.id)}>
                      {tipo.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'chips' && faltaCuenta ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {CUENTAS_BANCO.map((cuenta) => (
                    <button
                      key={cuenta.id}
                      type="button"
                      className="siri-chip"
                      onClick={() => elegirCuenta(cuenta.id)}
                    >
                      {cuenta.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'chips' && faltaOrigen ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {CUENTAS_TRANSFER_CHIP.map((cuenta) => (
                    <button
                      key={`from-${cuenta.id}`}
                      type="button"
                      className="siri-chip"
                      onClick={() => elegirOrigen(cuenta.id)}
                    >
                      De {cuenta.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'chips' && onHandoff && parse?.intent !== 'TRANSFER' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={abrirFormulario}>
                    Completar en formulario
                  </button>
                </div>
              ) : null}

              {fase === 'chips' && faltaDestino ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {CUENTAS_TRANSFER_CHIP.filter((cuenta) => cuenta.id !== parse?.fromAccountId).map((cuenta) => (
                    <button
                      key={`to-${cuenta.id}`}
                      type="button"
                      className="siri-chip"
                      onClick={() => elegirDestino(cuenta.id)}
                    >
                      A {cuenta.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-3 flex items-center justify-end gap-2">
                {fase === 'escucha' ? (
                  <button
                    type="button"
                    onClick={() => cerrarEscucha('manual')}
                    className="siri-ejecutar"
                    disabled={!parcial.trim()}
                  >
                    Ejecutar
                  </button>
                ) : fase === 'error' || fase === 'permiso' || (fase === 'chips' && faltaMonto && !parse?.candidatosMonto.length) ? (
                  <button type="button" onClick={() => void empezar()} className="siri-ejecutar">
                    Hablar otra vez
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>

      {toast ? (
        <div className="siri-toast pointer-events-auto fixed left-1/2 z-50 flex w-[min(92vw,380px)] -translate-x-1/2 items-center justify-between gap-3 px-4 py-3">
          <p className="min-w-0 truncate text-[13px] text-white">{toast.texto}</p>
          <button type="button" onClick={() => void deshacer()} className="shrink-0 text-[13px] font-semibold text-white">
            Deshacer ({restante}s)
          </button>
        </div>
      ) : null}
    </>
  );
}
