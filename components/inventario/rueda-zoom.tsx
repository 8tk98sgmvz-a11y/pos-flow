'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ZOOM_BASE,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_PASOS,
  limitarZoom,
  zoomCercano,
} from '@/lib/inventario/lector';
import { prepararFeedback, tickZoom, vibrarToque } from '@/lib/feedback';

const LENTES: { z: number; label: string; mm: string; pill: string }[] = [
  { z: 0.5, label: '0.5', mm: '13MM', pill: '0.5x' },
  { z: 1, label: '1x', mm: '24MM', pill: '1x' },
  { z: 2, label: '2', mm: '', pill: '2x' },
  { z: 4, label: '4', mm: '100MM', pill: '4x' },
  { z: 8, label: '8', mm: '', pill: '8x' },
];

const PX_POR_PASO = 22;
const ARCO = { cx: 180, cy: 228, r: 176, paso: 4.15 };

function etiqueta(zoom: number) {
  if (Math.abs(zoom - 1) < 0.05) return '1x';
  return zoom % 1 === 0 ? String(zoom) : zoom.toFixed(1);
}

export function RuedaZoom({
  valor,
  onChange,
}: {
  valor: number;
  onChange: (siguiente: number) => void;
}) {
  const [pulso, setPulso] = useState(0);
  const valorRef = useRef(valor);
  const onChangeRef = useRef(onChange);
  const ultimoPaso = useRef(Math.round(valor * 10));
  const arrastre = useRef<{ x: number; lastX: number; zoom: number; t: number; vx: number; movio: boolean } | null>(
    null
  );
  const inercia = useRef<number | null>(null);
  valorRef.current = valor;
  onChangeRef.current = onChange;

  function marcar(z: number) {
    const paso = Math.round(z * 10);
    if (paso === ultimoPaso.current) return;
    ultimoPaso.current = paso;
    tickZoom();
    setPulso((n) => n + 1);
  }

  function aplicar(siguiente: number, snap = false) {
    const z = snap ? zoomCercano(siguiente) : limitarZoom(siguiente);
    marcar(z);
    onChangeRef.current(z);
  }

  function detenerInercia() {
    if (inercia.current != null) {
      window.cancelAnimationFrame(inercia.current);
      inercia.current = null;
    }
  }

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const actual = arrastre.current;
      if (!actual) return;
      const dx = e.clientX - actual.x;
      if (Math.abs(dx) > 3) actual.movio = true;
      const ahora = performance.now();
      const dt = Math.max(8, ahora - actual.t);
      actual.vx = (e.clientX - actual.lastX) / dt;
      actual.lastX = e.clientX;
      actual.t = ahora;
      if (!actual.movio) return;
      aplicar(actual.zoom - dx / PX_POR_PASO / 10);
    };
    const soltar = () => {
      const actual = arrastre.current;
      arrastre.current = null;
      if (!actual || !actual.movio) return;
      let vZoom = (actual.vx / (PX_POR_PASO * 10)) * 16;
      const correr = () => {
        vZoom *= 0.9;
        if (Math.abs(vZoom) < 0.004) {
          aplicar(valorRef.current, true);
          inercia.current = null;
          return;
        }
        aplicar(valorRef.current - vZoom);
        inercia.current = window.requestAnimationFrame(correr);
      };
      detenerInercia();
      inercia.current = window.requestAnimationFrame(correr);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      detenerInercia();
    };
  }, []);

  const ticks = Math.round((ZOOM_MAX - ZOOM_MIN) / 0.1);

  function puntoArco(z: number, radio = ARCO.r) {
    const delta = (z - valor) / 0.1;
    const grados = -90 + delta * ARCO.paso;
    const ang = (grados * Math.PI) / 180;
    return {
      x: ARCO.cx + Math.cos(ang) * radio,
      y: ARCO.cy + Math.sin(ang) * radio,
      grados,
    };
  }

  return (
    <div
      className="relative h-[132px] w-[min(92vw,360px)] touch-none select-none overflow-hidden rounded-[28px] border border-white/12 bg-black/50 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl"
      role="slider"
      aria-label="Zoom de la cámara"
      aria-valuemin={ZOOM_MIN}
      aria-valuemax={ZOOM_MAX}
      aria-valuenow={valor}
      aria-valuetext={etiqueta(valor)}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('[data-lente]')) return;
        prepararFeedback();
        detenerInercia();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* algunos entornos no capturan el puntero */
        }
        arrastre.current = {
          x: e.clientX,
          lastX: e.clientX,
          zoom: valor,
          t: performance.now(),
          vx: 0,
          movio: false,
        };
      }}
    >
      <svg viewBox="0 0 360 132" className="h-full w-full">
        <text x="180" y="18" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="600">
          {etiqueta(valor)}
        </text>
        <polygon
          key={pulso}
          points="180,22 173,34 187,34"
          fill="#F5C518"
          style={{ transformOrigin: '180px 28px', animation: 'zoom-pulso 140ms ease-out' }}
        />
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const z = limitarZoom(ZOOM_MIN + i * 0.1);
          const mayor = ZOOM_PASOS.some((p) => Math.abs(p - z) < 0.01);
          const lente = LENTES.find((l) => Math.abs(l.z - z) < 0.01);
          const externo = puntoArco(z, ARCO.r);
          const interno = puntoArco(z, mayor ? ARCO.r - 16 : ARCO.r - 9);
          if (externo.grados < -156 || externo.grados > -24) return null;
          const etiquetaPos = puntoArco(z, ARCO.r - 34);
          return (
            <g key={z}>
              <line
                x1={externo.x}
                y1={externo.y}
                x2={interno.x}
                y2={interno.y}
                stroke={mayor ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.4)'}
                strokeWidth={mayor ? 1.6 : 1}
                strokeLinecap="round"
              />
              {lente && etiquetaPos.y < 118 ? (
                <text x={etiquetaPos.x} y={etiquetaPos.y} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="600">
                  {lente.label}
                  {lente.mm ? (
                    <tspan fill="rgba(255,255,255,0.55)" dx="3" fontSize="8">
                      {lente.mm}
                    </tspan>
                  ) : null}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between">
        {LENTES.map((lente) => {
          const activo = Math.abs(valor - lente.z) < 0.08 || (lente.z === ZOOM_BASE && Math.abs(valor - 1) < 0.08);
          return (
            <button
              key={lente.z}
              type="button"
              data-lente
              onClick={() => {
                prepararFeedback();
                tickZoom();
                setPulso((n) => n + 1);
                ultimoPaso.current = Math.round(lente.z * 10);
                onChange(lente.z);
              }}
              className={`h-7 min-w-8 rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                activo ? 'bg-white text-black' : 'text-white/75'
              }`}
            >
              {lente.pill}
            </button>
          );
        })}
      </div>
      <style>{`@keyframes zoom-pulso { 0%{ transform: scale(1.4); opacity:.3 } 100%{ transform: scale(1); opacity:1 } }`}</style>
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
      className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md ${
        activa
          ? 'border-amber-200 bg-amber-300 text-black shadow-[0_0_24px_rgba(252,211,77,0.45)]'
          : 'border-white/20 bg-black/55 text-white'
      } ${disponible ? '' : 'opacity-70'}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
        <path d="M9.2 2.4h5.6c.5 0 .9.4.8.9l-.7 3.2H9.1L8.4 3.3c-.1-.5.3-.9.8-.9Z" />
        <path d="M8.2 7.4h7.6v2.6c0 1.5-.6 2.8-1.7 3.8L12.8 15v5.2c0 .7-.5 1.2-1.2 1.2s-1.2-.5-1.2-1.2V15L9.1 13.8A5.2 5.2 0 0 1 8.2 10V7.4Z" />
      </svg>
    </button>
  );
}
