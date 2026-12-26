'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { centavosATexto, digitosACentavos, textoACentavos } from '@/lib/flujo/monto-fmt';

/**
 * Modelo banca (céntimos): cada dígito empuja el valor
 * 8 → 0.08 → 0.85 → 8.50 → 85.00 → 850.00
 * Display siempre X.XX; sin cursor trabado en el punto.
 */
export function MovimientoMonto({
  value,
  onChange,
  tono = '',
}: {
  value: string;
  onChange: (raw: string) => void;
  tono?: 'entrada' | 'salida' | 'retiro' | '';
}) {
  const colorMonto =
    tono === 'entrada'
      ? 'text-[#008060]'
      : tono === 'salida'
        ? 'text-[#C4320A]'
        : tono === 'retiro'
          ? 'text-[#8A5A00]'
          : 'text-[#1A1A1A]';
  const colorPrefijo =
    tono === 'entrada'
      ? 'text-[#008060]'
      : tono === 'salida'
        ? 'text-[#C4320A]'
        : tono === 'retiro'
          ? 'text-[#8A5A00]'
          : 'text-[#616161]';
  const [centavos, setCentavos] = useState(() => textoACentavos(value));
  const ref = useRef<HTMLInputElement>(null);
  const mostrar = centavosATexto(centavos);

  const aplicar = (next: number) => {
    const safe = Math.max(0, Math.min(Math.floor(next), 99_999_999));
    setCentavos(safe);
    onChange(centavosATexto(safe));
  };

  const empujarDigitos = (digitos: string, reemplazar: boolean) => {
    const limpio = digitos.replace(/\D/g, '');
    if (!limpio) return;
    let next = reemplazar ? 0 : centavos;
    for (const ch of limpio) next = next * 10 + Number(ch);
    aplicar(digitosACentavos(String(next)));
  };

  const todoSeleccionado = () => {
    const el = ref.current;
    return !!el && el.selectionStart === 0 && el.selectionEnd === el.value.length && el.value.length > 0;
  };

  const onBeforeInput = (e: FormEvent<HTMLInputElement>) => {
    const ne = e.nativeEvent as InputEvent;
    const tipo = ne.inputType || '';

    if (tipo.startsWith('insert') || tipo.startsWith('delete') || tipo === 'historyUndo') {
      e.preventDefault();
    }

    if (tipo === 'insertText' && ne.data && /^\d+$/.test(ne.data)) {
      empujarDigitos(ne.data, todoSeleccionado());
      return;
    }

    if (tipo === 'insertFromPaste' && ne.data) {
      empujarDigitos(ne.data.replace(/\D/g, '') || '0', true);
      return;
    }

    if (tipo === 'deleteContentBackward' || tipo === 'deleteContentForward' || tipo === 'deleteByCut') {
      aplicar(Math.floor(centavos / 10));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Fallback si el navegador no dispara beforeinput con teclas.
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      empujarDigitos(e.key, todoSeleccionado());
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      aplicar(Math.floor(centavos / 10));
    }
  };

  return (
    <div className="py-2 text-center">
      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#616161]">Monto</p>
      <div className="flex items-baseline justify-center gap-1.5">
        <span className={`text-[22px] font-semibold tabular-nums ${colorPrefijo}`}>S/</span>
        <input
          ref={ref}
          inputMode="decimal"
          autoFocus
          aria-label="Monto en soles"
          value={mostrar}
          onChange={() => {
            /* valor lo manda beforeinput/keydown */
          }}
          onBeforeInput={onBeforeInput}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target.select()}
          className={`w-[min(100%,12rem)] bg-transparent text-center text-[36px] font-semibold tracking-[-0.03em] tabular-nums outline-none caret-transparent ${colorMonto}`}
        />
      </div>
    </div>
  );
}
