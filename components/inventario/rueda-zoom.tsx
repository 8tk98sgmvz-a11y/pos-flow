'use client';

import { useEffect, useRef } from 'react';
import { ZOOM_MAX, ZOOM_MIN, limitarZoom } from '@/lib/inventario/lector';
import { vibrarToque } from '@/lib/feedback';

const TICKS = 48;

function etiqueta(zoom: number) {
  return `${zoom.toFixed(zoom % 1 === 0 ? 0 : 1)}×`;
}

export function RuedaZoom({
  valor,
  onChange,
}: {
  valor: number;
  onChange: (siguiente: number) => void;
}) {
  const arrastre = useRef<{ x: number; zoom: number; movio: boolean } | null>(null);
  const ultimoPaso = useRef(Math.round(valor * 10));
  const valorRef = useRef(valor);
  const onChangeRef = useRef(onChange);
  valorRef.current = valor;
  onChangeRef.current = onChange;
  const giro = ((valor - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN)) * 280 - 140;

  function aplicar(siguiente: number) {
    const z = limitarZoom(siguiente);
    const paso = Math.round(z * 10);
    if (paso !== ultimoPaso.current) {
      ultimoPaso.current = paso;
      if (paso % 5 === 0) vibrarToque();
    }
    onChangeRef.current(z);
  }

  function ciclo() {
    const actual = valorRef.current;
    const siguiente = actual < 1.5 ? 2 : actual < 2.5 ? 3 : 1;
    vibrarToque();
    ultimoPaso.current = Math.round(siguiente * 10);
    onChangeRef.current(siguiente);
  }

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const actual = arrastre.current;
      if (!actual) return;
      const dx = e.clientX - actual.x;
      if (Math.abs(dx) > 4) actual.movio = true;
      aplicar(actual.zoom + dx / 72);
    };
    const soltar = () => {
      const actual = arrastre.current;
      arrastre.current = null;
      if (actual && !actual.movio) ciclo();
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
  }, []);

  return (
    <div
      className="relative h-[112px] w-[112px] touch-none select-none"
      role="slider"
      aria-label="Zoom de la cámara"
      aria-valuemin={ZOOM_MIN}
      aria-valuemax={ZOOM_MAX}
      aria-valuenow={valor}
      aria-valuetext={etiqueta(valor)}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* algunos entornos no capturan el puntero */
        }
        arrastre.current = { x: e.clientX, zoom: valor, movio: false };
      }}
    >
      <svg viewBox="0 0 112 112" className="absolute inset-0 h-full w-full drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
        <circle cx="56" cy="56" r="54" fill="rgba(12,12,12,0.62)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
        <g transform={`rotate(${giro} 56 56)`}>
          {Array.from({ length: TICKS }, (_, i) => {
            const ang = (i / TICKS) * 360;
            const mayor = i % 6 === 0;
            return (
              <line
                key={i}
                x1="56"
                y1={mayor ? 7 : 10}
                x2="56"
                y2={mayor ? 19 : 16}
                stroke={mayor ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.4)'}
                strokeWidth={mayor ? 1.8 : 1.1}
                strokeLinecap="round"
                transform={`rotate(${ang} 56 56)`}
              />
            );
          })}
        </g>
        <polygon points="56,4 51,13 61,13" fill="#F5C518" />
        <circle cx="56" cy="56" r="32" fill="rgba(255,255,255,0.97)" />
      </svg>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[18px] font-semibold tabular-nums tracking-tight text-black">
        {etiqueta(valor)}
      </span>
    </div>
  );
}

export function BotonLinterna({
  activa,
  disponible,
  onClick,
}: {
  activa: boolean;
  disponible: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        vibrarToque();
        onClick();
      }}
      aria-pressed={activa}
      aria-label={activa ? 'Apagar linterna' : 'Encender linterna'}
      className={`flex h-[72px] w-[72px] items-center justify-center rounded-full border backdrop-blur-md ${
        activa
          ? 'border-amber-200 bg-amber-300 text-black shadow-[0_0_24px_rgba(252,211,77,0.45)]'
          : 'border-white/20 bg-black/55 text-white'
      } ${disponible ? '' : 'opacity-70'}`}
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden>
        <path d="M9.2 2.4h5.6c.5 0 .9.4.8.9l-.7 3.2H9.1L8.4 3.3c-.1-.5.3-.9.8-.9Z" />
        <path d="M8.2 7.4h7.6v2.6c0 1.5-.6 2.8-1.7 3.8L12.8 15v5.2c0 .7-.5 1.2-1.2 1.2s-1.2-.5-1.2-1.2V15L9.1 13.8A5.2 5.2 0 0 1 8.2 10V7.4Z" />
      </svg>
    </button>
  );
}
