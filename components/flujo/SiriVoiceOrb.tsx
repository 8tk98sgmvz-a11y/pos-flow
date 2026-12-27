'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CanalGasto } from '@/lib/caja';
import { CUENTAS_BANCO, type CuentaBanco } from '@/lib/cuentas-banco';
import { prepararFeedback, sonarChime, triggerFeedback } from '@/lib/feedback';
import {
  completarParse,
  confirmarMontoAlto,
  CUENTAS_TRANSFER_CHIP,
  desdeCents,
  lineaVistaPrevia,
  MONTOS_RAPIDOS,
  puedeAutoAsentar,
  type CuentaTransfer,
  type FastFinanceParse,
} from '@/lib/flujo/fast-finance-parser';
import { leerVozLiteral, type LecturaVoz } from '@/lib/flujo/intencion-voz';
import { executeVoiceAction } from '@/lib/voz/executeVoiceAction';
import { interpretarAudioVoz } from '@/lib/voz/cliente';
import type { InitialValuesMovimiento } from '@/lib/voz/schema';
import { TIPOS_MOV, type TipoMovUi } from '@/lib/flujo/naturaleza';
import {
  postJournalEntry,
  postTransferEntry,
  revertirJournalEntry,
  type JournalPosted,
} from '@/lib/flujo/post-journal-entry';
import { leerSilencioMs, mimeGrabacion } from '@/lib/flujo/stt-cliente';
import { cancelarHabla, fraseDeAsiento, fraseDeLectura, hablarCorto } from '@/lib/flujo/voz-salida';
import { RobotIcon } from './RobotIcon';

const DESHACER_MS = 5000;
const VISTA_MS = 400;
const VOZ_RMS = 0.028;
const TRANSCRIBE_MAX_MS = 18000;

type SpeechAlt = { transcript: string };
type SpeechItem = ArrayLike<SpeechAlt> & { isFinal?: boolean };
type SpeechResult = { results: ArrayLike<SpeechItem>; resultIndex?: number };
type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((ev: SpeechResult) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};
type SpeechCtor = new () => SpeechRec;

type Fase = 'idle' | 'listening' | 'transcribing' | 'confirming' | 'syncing' | 'speaking' | 'error';

type ToastVoz = {
  texto: string;
  posted: JournalPosted;
  hasta: number;
};

const ETIQUETA: Record<Fase, string> = {
  idle: 'Listo',
  listening: 'Escuchando',
  transcribing: 'Entendiendo',
  confirming: 'Confirmando',
  syncing: 'Sincronizando',
  speaking: 'Respondiendo',
  error: 'Revisar',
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

function comoLectura(parse: FastFinanceParse, previa: LecturaVoz): LecturaVoz {
  const incompleto =
    parse.missing_fields.length > 0 ||
    parse.risk_flags.includes('monto_alto') ||
    parse.risk_flags.includes('ambiguedad_monto');
  return {
    ...parse,
    intencion: previa.intencion,
    accion: incompleto ? 'confirmar' : 'asentar',
    ruc: previa.ruc,
    cantidad: parse.cantidad ?? previa.cantidad,
  };
}

export function SiriVoiceOrb({
  onHandoff,
  cabecera = false,
}: {
  onHandoff?: (valores: InitialValuesMovimiento) => void;
  cabecera?: boolean;
}) {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>('idle');
  const [parcial, setParcial] = useState('');
  const [aviso, setAviso] = useState('');
  const [parse, setParse] = useState<LecturaVoz | null>(null);
  const [toast, setToast] = useState<ToastVoz | null>(null);
  const [ahora, setAhora] = useState(Date.now());

  const orbRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const grabadorRef = useRef<MediaRecorder | null>(null);
  const trozosRef = useRef<Blob[]>([]);
  const mimeRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const bargeStreamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef(0);
  const faseRef = useRef<Fase>('idle');
  const textoRef = useRef('');
  const vistaTimerRef = useRef(0);
  const transcribeTimerRef = useRef(0);
  const ultimaVozRef = useRef(0);
  const silencioArmadoRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const vueloRef = useRef<JournalPosted | null>(null);
  const cerrarEscuchaRef = useRef<(motivo: 'manual' | 'silencio' | 'cancelar') => void>(() => {});
  const parcialTimerRef = useRef(0);
  const parcialAbortRef = useRef<AbortController | null>(null);
  const empezarRef = useRef<() => void>(() => {});

  faseRef.current = fase;

  const marcarNivel = (rms: number) => {
    const nivel = Math.max(0, Math.min(1, (rms - 0.01) / 0.12));
    orbRef.current?.style.setProperty('--voz-nivel', nivel.toFixed(3));
  };

  const pintarOnda = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) {
      if (faseRef.current === 'listening' || faseRef.current === 'speaking') {
        rafRef.current = window.requestAnimationFrame(pintarOnda);
      }
      return;
    }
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
    marcarNivel(rms);
    if (rms >= VOZ_RMS) {
      ultimaVozRef.current = Date.now();
      silencioArmadoRef.current = true;
      if (faseRef.current === 'speaking') {
        cancelarHabla();
        empezarRef.current();
        return;
      }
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
      faseRef.current === 'listening' &&
      silencioArmadoRef.current &&
      Date.now() - ultimaVozRef.current >= leerSilencioMs()
    ) {
      cerrarEscuchaRef.current('silencio');
      return;
    }
    rafRef.current = window.requestAnimationFrame(pintarOnda);
  }, []);

  const soltarBarge = useCallback(() => {
    bargeStreamRef.current?.getTracks().forEach((t) => t.stop());
    bargeStreamRef.current = null;
  }, []);

  const soltarAudio = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    analyserRef.current = null;
    marcarNivel(0);
    const grabador = grabadorRef.current;
    grabadorRef.current = null;
    if (grabador && grabador.state !== 'inactive') {
      try {
        grabador.stop();
      } catch {
        /* ignore */
      }
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    soltarBarge();
    if (audioRef.current) {
      void audioRef.current.close().catch(() => {});
      audioRef.current = null;
    }
  }, [soltarBarge]);

  const blobDeGrabacion = useCallback(() => {
    const grabador = grabadorRef.current;
    grabadorRef.current = null;
    if (!grabador || grabador.state === 'inactive') {
      return Promise.resolve(new Blob(trozosRef.current, { type: mimeRef.current || 'audio/webm' }));
    }
    return new Promise<Blob>((resolve) => {
      grabador.onstop = () => {
        resolve(new Blob(trozosRef.current, { type: mimeRef.current || grabador.mimeType || 'audio/webm' }));
      };
      try {
        grabador.stop();
      } catch {
        resolve(new Blob(trozosRef.current, { type: mimeRef.current || 'audio/webm' }));
      }
    });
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

  const publicar = useCallback(async (actual: LecturaVoz) => {
    if (actual.montoCents == null) return;
    if (actual.intent === 'TRANSFER') {
      if (!actual.fromAccountId || !actual.toAccountId || actual.fromAccountId === actual.toAccountId) return;
    } else if (!actual.tipo || !actual.cuenta) {
      return;
    }
    const monto = desdeCents(actual.montoCents);
    const linea = lineaVistaPrevia({ ...actual, monto, montoCents: actual.montoCents });
    if (!linea.includes(`S/ ${monto.toFixed(2)}`)) {
      setFase('confirming');
      setParse({
        ...actual,
        monto: null,
        montoCents: null,
        missing_fields: ['amount', ...actual.missing_fields.filter((f) => f !== 'amount')],
        accion: 'confirmar',
      });
      setAviso('El monto no coincide. Elige el importe.');
      hablarCorto('Confirma el monto.');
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
    faseRef.current = 'syncing';
    setFase('syncing');
    setParcial(linea);
    setParse(null);
    setAviso('Guardando…');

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
        hablarCorto('El monto no coincide.');
        return;
      }
      faseRef.current = 'speaking';
      setFase('speaking');
      setAviso('');
      triggerFeedback('voice_commit');
      setToast({
        texto: linea,
        posted,
        hasta: Date.now() + DESHACER_MS,
      });
      hablarCorto(fraseDeAsiento(actual));
    } catch (error) {
      vueloRef.current = null;
      if (abort.signal.aborted) return;
      setFase('error');
      setAviso(error instanceof Error ? error.message : 'No se pudo registrar.');
      hablarCorto('No pude registrarlo.');
    }
  }, []);

  const ejecutarParse = useCallback(
    (actual: LecturaVoz) => {
      window.clearTimeout(vistaTimerRef.current);
      const linea = lineaVistaPrevia(actual);
      setParse(actual);
      setParcial(actual.raw_transcript || linea);

      if (actual.accion === 'abrir_cierre' || actual.accion === 'abrir_caja' || actual.accion === 'solo_ruc') {
        faseRef.current = 'confirming';
        setFase('confirming');
        setAviso(
          actual.accion === 'abrir_cierre'
            ? 'El cierre de caja se confirma en su pantalla.'
            : actual.accion === 'abrir_caja'
              ? 'La devolución se registra en caja.'
              : 'El RUC no se toma como monto.'
        );
        hablarCorto(fraseDeLectura(actual));
        return;
      }

      const incompleto =
        actual.intent === 'TRANSFER'
          ? !puedeAutoAsentar(actual) || actual.montoCents == null || !actual.fromAccountId || !actual.toAccountId
          : !puedeAutoAsentar(actual) || !actual.tipo || !actual.cuenta || actual.montoCents == null;
      if (incompleto) {
        faseRef.current = 'confirming';
        setFase('confirming');
        setAviso(
          actual.fiado
            ? 'El fiado no entra a caja. Elige cómo seguir.'
            : actual.risk_flags.includes('monto_alto')
              ? 'Monto alto. Confirma con un toque.'
              : actual.missing_fields.includes('amount')
                ? 'Confirma el monto antes de registrar.'
                : actual.intent === 'TRANSFER'
                  ? 'Elige origen y destino.'
                  : 'Falta un dato. Tócalo aquí.'
        );
        hablarCorto(fraseDeLectura(actual));
        return;
      }

      faseRef.current = 'confirming';
      setFase('confirming');
      setAviso(linea);
      vistaTimerRef.current = window.setTimeout(() => {
        if (faseRef.current !== 'confirming') return;
        void publicar(actual);
      }, VISTA_MS);
    },
    [publicar]
  );

  const cerrarEscucha = useCallback(
    (motivo: 'manual' | 'silencio' | 'cancelar') => {
      if (faseRef.current !== 'listening') return;
      window.clearInterval(parcialTimerRef.current);
      parcialAbortRef.current?.abort();
      detenerMotor();
      if (motivo === 'cancelar') {
        soltarAudio();
        faseRef.current = 'idle';
        setFase('idle');
        setAviso('');
        setParcial('');
        return;
      }
      faseRef.current = 'transcribing';
      setFase('transcribing');
      setAviso('Entendiendo el audio…');
      window.clearTimeout(transcribeTimerRef.current);
      transcribeTimerRef.current = window.setTimeout(() => {
        if (faseRef.current !== 'transcribing') return;
        abortRef.current?.abort();
        faseRef.current = 'error';
        setFase('error');
        setAviso('La transcripción tardó demasiado. Toca para hablar otra vez.');
      }, TRANSCRIBE_MAX_MS);
      const abort = abortRef.current || new AbortController();
      void (async () => {
        try {
          const blob = await blobDeGrabacion();
          soltarAudio();
          if (blob.size < 200) {
            window.clearTimeout(transcribeTimerRef.current);
            faseRef.current = 'error';
            setFase('error');
            setAviso('No escuché nada. Toca el orbe y vuelve a hablar.');
            return;
          }
          const mime = mimeRef.current || blob.type || 'audio/webm';
          const lectura = await interpretarAudioVoz(blob, mime, abort.signal);
          window.clearTimeout(transcribeTimerRef.current);
          if (faseRef.current !== 'transcribing') return;
          const texto = lectura.transcript || lectura.nota;
          textoRef.current = texto;
          setParcial(texto || 'Listo');
          const accion = await executeVoiceAction(lectura, {
            rawTranscript: texto,
            id: `voz-${Date.now()}`,
            signal: abort.signal,
          });
          if (accion.modo === 'modal') {
            faseRef.current = 'idle';
            setFase('idle');
            setAviso('');
            onHandoff?.(accion.initialValues);
            return;
          }
          faseRef.current = 'speaking';
          setFase('speaking');
          triggerFeedback('voice_commit');
          setToast({
            texto: accion.texto,
            posted: accion.posted,
            hasta: Date.now() + DESHACER_MS,
          });
          hablarCorto(accion.posted.naturaleza === 'retiro' ? 'Retiro listo.' : 'Listo.');
        } catch (error) {
          window.clearTimeout(transcribeTimerRef.current);
          soltarAudio();
          if (abort.signal.aborted) return;
          faseRef.current = 'error';
          setFase('error');
          setAviso(error instanceof Error ? error.message : 'No se pudo transcribir.');
        }
      })();
    },
    [blobDeGrabacion, detenerMotor, onHandoff, soltarAudio]
  );
  cerrarEscuchaRef.current = cerrarEscucha;

  const arrancarMotor = useCallback(() => {
    const Ctor = motorVoz();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'es-PE';
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const ultimo = ev.results[ev.results.length - 1];
      const texto = String(ultimo?.[0]?.transcript || '').trim();
      if (!texto) return;
      setParcial(texto);
      ultimaVozRef.current = Date.now();
      silencioArmadoRef.current = true;
    };
    rec.onerror = () => {
      /* El parcial nativo es solo visual. El texto final sale del audio. */
    };
    rec.onend = () => {
      if (faseRef.current !== 'listening' || recRef.current !== rec) return;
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
      /* sin parcial en vivo; el audio igual se transcribe al cortar */
    }
  }, []);

  const empezar = useCallback(async () => {
    cancelarHabla();
    window.clearTimeout(vistaTimerRef.current);
    window.clearTimeout(transcribeTimerRef.current);
    window.clearInterval(parcialTimerRef.current);
    parcialAbortRef.current?.abort();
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
    textoRef.current = '';
    setParcial('');
    setParse(null);
    setAviso('');
    faseRef.current = 'listening';
    setFase('listening');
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
      if (faseRef.current !== 'listening') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const mime = mimeGrabacion();
      mimeRef.current = mime;
      trozosRef.current = [];
      if (typeof MediaRecorder !== 'undefined') {
        const grabador = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        grabador.ondataavailable = (ev) => {
          if (ev.data.size) trozosRef.current.push(ev.data);
        };
        grabadorRef.current = grabador;
        grabador.start(200);
      }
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
        setFase('error');
        setAviso('El micrófono está bloqueado. Actívalo en Ajustes de Safari para registrar por voz.');
        return;
      }
      setFase('error');
      setAviso('No se pudo abrir el micrófono.');
    }
  }, [arrancarMotor, detenerMotor, pintarOnda, soltarAudio]);
  empezarRef.current = () => {
    void empezar();
  };

  const escucharBarge = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (faseRef.current !== 'speaking') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      bargeStreamRef.current = stream;
      const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const audio = new AC();
      audioRef.current = audio;
      if (audio.state === 'suspended') await audio.resume();
      const source = audio.createMediaStreamSource(stream);
      const analyser = audio.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      rafRef.current = window.requestAnimationFrame(pintarOnda);
    } catch {
      /* el toque sigue pudiendo interrumpir */
    }
  }, [pintarOnda]);

  useEffect(() => {
    if (fase !== 'speaking') return;
    void escucharBarge();
    const fin = window.setTimeout(() => {
      if (faseRef.current !== 'speaking') return;
      cancelarHabla();
      soltarAudio();
      faseRef.current = 'idle';
      setFase('idle');
    }, 2800);
    return () => window.clearTimeout(fin);
  }, [escucharBarge, fase, soltarAudio]);

  useEffect(() => {
    return () => {
      cancelarHabla();
      abortRef.current?.abort();
      parcialAbortRef.current?.abort();
      window.clearInterval(parcialTimerRef.current);
      window.clearTimeout(vistaTimerRef.current);
      window.clearTimeout(transcribeTimerRef.current);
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

  const aplicar = (siguiente: FastFinanceParse) => {
    if (!parse) return;
    ejecutarParse(comoLectura(siguiente, parse));
  };

  const elegirTipo = (tipo: TipoMovUi) => {
    if (!parse) return;
    aplicar(completarParse(parse, { tipo, fiado: false }));
  };

  const elegirCuenta = (cuenta: CuentaBanco) => {
    if (!parse) return;
    aplicar(completarParse(parse, { cuenta, fiado: false }));
  };

  const elegirOrigen = (fromAccountId: CuentaTransfer) => {
    if (!parse) return;
    aplicar(completarParse(parse, { fromAccountId }));
  };

  const elegirDestino = (toAccountId: CuentaTransfer) => {
    if (!parse) return;
    aplicar(completarParse(parse, { toAccountId }));
  };

  const elegirMonto = (monto: number) => {
    if (!parse) return;
    aplicar(completarParse(parse, { monto, fiado: false }));
  };

  const abrirFormulario = () => {
    if (!parse || !onHandoff) return;
    onHandoff({
      tipo: parse.tipo === 'entrada' || parse.tipo === 'salida' || parse.tipo === 'retiro' ? parse.tipo : '',
      monto: parse.montoCents == null ? null : desdeCents(parse.montoCents),
      cuenta:
        parse.cuenta === 'EFECTIVO' ||
        parse.cuenta === 'BCP' ||
        parse.cuenta === 'BBVA' ||
        parse.cuenta === 'INTERBANK'
          ? parse.cuenta
          : '',
      canal:
        parse.cuenta === 'EFECTIVO' ||
        parse.cuenta === 'BCP' ||
        parse.cuenta === 'BBVA' ||
        parse.cuenta === 'INTERBANK'
          ? parse.cuenta
          : '',
      nota: parse.concepto,
    });
    faseRef.current = 'idle';
    setFase('idle');
    setParse(null);
    setAviso('');
    setParcial('');
  };

  const deshacer = async () => {
    if (!toast) return;
    cancelarHabla();
    const posted = toast.posted;
    setToast(null);
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    try {
      await revertirJournalEntry(posted, abort.signal);
      triggerFeedback('voice_commit');
      hablarCorto('Deshecho.');
    } catch (error) {
      if (abort.signal.aborted) return;
      setFase('error');
      setAviso(error instanceof Error ? error.message : 'No se pudo deshacer.');
    }
  };

  const cerrarTodo = () => {
    cancelarHabla();
    window.clearTimeout(vistaTimerRef.current);
    window.clearTimeout(transcribeTimerRef.current);
    window.clearInterval(parcialTimerRef.current);
    parcialAbortRef.current?.abort();
    abortRef.current?.abort();
    detenerMotor();
    soltarAudio();
    faseRef.current = 'idle';
    setFase('idle');
    setAviso('');
    setParse(null);
    setParcial('');
  };

  const activo = fase !== 'idle';
  const restante = toast ? Math.max(0, Math.ceil((toast.hasta - ahora) / 1000)) : 0;
  const faltaMonto = Boolean(parse && parse.missing_fields.includes('amount'));
  const montoAlto = Boolean(parse && parse.risk_flags.includes('monto_alto') && parse.montoCents != null);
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

  const empezarVoz = () => {
    prepararFeedback();
    sonarChime();
    cancelarHabla();
    void empezar();
  };

  if (cabecera && !activo) {
    return (
      <>
        <button
          type="button"
          aria-label="Registrar movimiento con voz"
          onPointerDown={empezarVoz}
          className="glass-button flex h-10 w-10 items-center justify-center p-0 text-[#1A1A1A]"
        >
          <RobotIcon className="h-5 w-5" />
        </button>
        {toast ? (
          <div className="siri-toast pointer-events-auto fixed left-1/2 z-50 flex w-[min(92vw,380px)] -translate-x-1/2 items-center justify-between gap-3 px-4 py-3">
            <p className="min-w-0 truncate text-[13px] text-white">{toast.texto}</p>
            <button
              type="button"
              onPointerDown={() => {
                cancelarHabla();
                void deshacer();
              }}
              className="shrink-0 text-[13px] font-semibold text-white"
            >
              Deshacer ({restante}s)
            </button>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <div className="siri-orb-dock pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3">
        <div ref={orbRef} className={`siri-orb pointer-events-auto ${activo ? 'siri-orb-activo' : ''}`}>
          {!activo ? (
            <button
              type="button"
              aria-label="Registrar movimiento con voz"
              onPointerDown={empezarVoz}
              className="siri-orb-reposo"
            >
              <RobotIcon className="h-5 w-5" />
              <span>Voz</span>
            </button>
          ) : (
            <div className="siri-orb-barra">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="siri-estado">{ETIQUETA[fase]}</span>
                  <p className="mt-1 text-[13px] leading-snug text-[#1A1A1A]">
                    {fase === 'listening'
                      ? parcial || 'Habla ahora'
                      : fase === 'transcribing'
                        ? parcial || 'Leyendo el audio'
                        : fase === 'syncing'
                          ? parcial || 'Guardando'
                          : fase === 'confirming'
                            ? parcial || 'Confirma el movimiento'
                            : fase === 'speaking'
                              ? 'Toca o habla para interrumpir'
                              : parcial || (fase === 'error' ? 'No se pudo registrar' : 'Listo')}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar voz"
                  onPointerDown={cerrarTodo}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#616161]"
                >
                  ×
                </button>
              </div>

              {fase === 'listening' || fase === 'speaking' ? (
                <canvas ref={canvasRef} className="mt-2 h-9 w-full" aria-hidden />
              ) : null}

              {aviso && fase !== 'listening' ? (
                <p className="mt-2 text-[12px] leading-snug text-[#616161]">{aviso}</p>
              ) : null}

              {fase === 'confirming' && montoAlto && parse?.monto != null ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="siri-chip"
                    onClick={() => parse && ejecutarParse(comoLectura(confirmarMontoAlto(parse), parse))}
                  >
                    Confirmar S/ {parse.monto.toFixed(2)}
                  </button>
                </div>
              ) : null}

              {fase === 'confirming' && faltaMonto ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {montosChip.map((monto) => (
                    <button key={monto} type="button" className="siri-chip" onClick={() => elegirMonto(monto)}>
                      S/ {monto.toFixed(2)}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'confirming' && parse?.accion === 'abrir_cierre' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={() => router.push('/cierre')}>
                    Abrir cierre
                  </button>
                </div>
              ) : null}

              {fase === 'confirming' && parse?.accion === 'abrir_caja' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={() => router.push('/pos')}>
                    Ir a caja
                  </button>
                </div>
              ) : null}

              {fase === 'confirming' && parse?.fiado ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={() => router.push('/pos')}>
                    Ir a caja
                  </button>
                  <button
                    type="button"
                    className="siri-chip"
                    onClick={() => parse && aplicar(completarParse(parse, { fiado: false }))}
                  >
                    Es un movimiento
                  </button>
                </div>
              ) : null}

              {fase === 'confirming' && faltaTipo && !parse?.fiado && parse?.accion !== 'abrir_cierre' && parse?.accion !== 'abrir_caja' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {TIPOS_MOV.map((tipo) => (
                    <button key={tipo.id} type="button" className="siri-chip" onClick={() => elegirTipo(tipo.id)}>
                      {tipo.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {fase === 'confirming' && faltaCuenta ? (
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

              {fase === 'confirming' && faltaOrigen ? (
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

              {fase === 'confirming' && onHandoff && parse?.intent !== 'TRANSFER' && parse?.accion !== 'abrir_cierre' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="siri-chip" onClick={abrirFormulario}>
                    Completar en formulario
                  </button>
                </div>
              ) : null}

              {fase === 'confirming' && faltaDestino ? (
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
                {fase === 'listening' ? (
                  <button type="button" onClick={() => cerrarEscucha('manual')} className="siri-ejecutar">
                    Ejecutar
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={() => {
                      prepararFeedback();
                      sonarChime();
                      cancelarHabla();
                      void empezar();
                    }}
                    className="siri-ejecutar"
                  >
                    {fase === 'speaking' ? 'Interrumpir' : 'Hablar'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {toast ? (
        <div className="siri-toast pointer-events-auto fixed left-1/2 z-50 flex w-[min(92vw,380px)] -translate-x-1/2 items-center justify-between gap-3 px-4 py-3">
          <p className="min-w-0 truncate text-[13px] text-white">{toast.texto}</p>
          <button
            type="button"
            onPointerDown={() => {
              cancelarHabla();
              void deshacer();
            }}
            className="shrink-0 text-[13px] font-semibold text-white"
          >
            Deshacer ({restante}s)
          </button>
        </div>
      ) : null}
    </>
  );
}
