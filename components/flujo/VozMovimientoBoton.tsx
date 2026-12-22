'use client';

import { useRef, useState } from 'react';
import { interpretarMovimientoVoz, type MovimientoVoz } from '@/lib/flujo/interpretar-voz';
import { RobotIcon } from './RobotIcon';

type SpeechResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type SpeechError = { error: string };
type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechResult) => void) | null;
  onerror: ((ev: SpeechError) => void) | null;
  onend: (() => void) | null;
};

type SpeechCtor = new () => SpeechRec;

function motorVoz(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VozMovimientoBoton({ onFrase }: { onFrase: (voz: MovimientoVoz) => void }) {
  const recRef = useRef<SpeechRec | null>(null);
  const [escuchando, setEscuchando] = useState(false);
  const [aviso, setAviso] = useState('');

  const alternar = () => {
    if (escuchando) {
      recRef.current?.stop();
      return;
    }
    const Ctor = motorVoz();
    if (!Ctor) {
      setAviso('Este navegador no escucha la voz.');
      return;
    }
    const rec = new Ctor();
    rec.lang = 'es-PE';
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const texto = String(ev.results?.[0]?.[0]?.transcript || '').trim();
      if (!texto) return;
      setAviso('');
      onFrase(interpretarMovimientoVoz(texto));
    };
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') setAviso('Permite el micrófono para registrar por voz.');
      else if (ev.error !== 'aborted' && ev.error !== 'no-speech') setAviso('No se pudo escuchar.');
      setEscuchando(false);
    };
    rec.onend = () => setEscuchando(false);
    recRef.current = rec;
    setAviso('');
    setEscuchando(true);
    try {
      rec.start();
    } catch {
      setEscuchando(false);
      setAviso('No se pudo abrir el micrófono.');
    }
  };

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={escuchando ? 'Escuchando' : 'Registrar movimiento con voz'}
        aria-pressed={escuchando}
        onClick={alternar}
        className={`glass-button flex h-10 w-10 items-center justify-center p-0 ${
          escuchando ? 'text-[#008060] ring-2 ring-[#008060]' : 'text-[#1A1A1A]'
        }`}
      >
        <RobotIcon />
      </button>
      {escuchando || aviso ? (
        <span className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-30 w-max max-w-[220px] rounded-lg border border-[#E3E3E3] bg-white px-2 py-1 text-right text-[11px] text-[#616161] shadow-sm">
          {escuchando ? 'Escuchando…' : aviso}
        </span>
      ) : null}
    </span>
  );
}
