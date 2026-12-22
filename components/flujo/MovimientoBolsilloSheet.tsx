'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { CanalGasto } from '@/lib/caja';
import { useMovil } from '@/lib/flujo/use-movil';
import { sonarAbrirSelector, sonarTick } from '@/lib/sonido';
import { MovimientoBolsilloLista } from './MovimientoBolsilloLista';

type Props = {
  value: CanalGasto | '';
  anclaRef: RefObject<HTMLElement | null>;
  onElegir: (id: CanalGasto) => void;
  onCerrar: () => void;
};

function elegirYCerrar(onElegir: Props['onElegir'], onCerrar: Props['onCerrar'], id: CanalGasto) {
  sonarTick();
  onElegir(id);
  onCerrar();
}

type Caja = { top: number; left: number; width: number };

function medirAncla(el: HTMLElement | null): Caja | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.bottom + 6, left: r.left, width: r.width };
}

/** PC: menú compacto anclado al campo, portaleado sobre el modal. */
function MenuEscritorio({ value, anclaRef, onElegir, onCerrar }: Props) {
  const [caja, setCaja] = useState<Caja | null>(() => medirAncla(anclaRef.current));

  useLayoutEffect(() => {
    const sync = () => setCaja(medirAncla(anclaRef.current));
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [anclaRef]);

  useEffect(() => {
    sonarAbrirSelector();
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node;
      if (anclaRef.current?.contains(t)) return;
      const menu = document.getElementById('bolsillo-menu-pc');
      if (menu?.contains(t)) return;
      onCerrar();
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [anclaRef, onCerrar]);

  if (!caja) return null;

  return createPortal(
    <div
      id="bolsillo-menu-pc"
      role="listbox"
      aria-label="Elegir cuenta"
      style={{ top: caja.top, left: caja.left, width: caja.width }}
      className="fixed z-[90] max-h-64 overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white shadow-[0_8px_28px_rgba(26,26,26,0.12)]"
    >
      <div className="border-b border-[#E3E3E3] px-3 py-2">
        <p className="text-[12px] font-medium text-[#616161]">Cuenta</p>
      </div>
      <div className="max-h-56 overflow-y-auto">
        <MovimientoBolsilloLista
          value={value}
          onElegir={(id) => elegirYCerrar(onElegir, onCerrar, id)}
        />
      </div>
    </div>,
    document.body
  );
}

/** Celular: hoja inferior — Yape, Plin, salidas intactos. */
function HojaMovil({ value, onElegir, onCerrar }: Props) {
  useEffect(() => {
    sonarAbrirSelector();
  }, []);

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Cerrar cuentas"
        className="fixed inset-0 z-[80] bg-[#1A1A1A]/35"
        onClick={onCerrar}
      />
      <div
        role="dialog"
        aria-label="Elegir cuenta"
        className="fixed inset-x-0 bottom-0 z-[81] flex max-h-[52vh] flex-col overflow-hidden rounded-t-2xl border border-[#E3E3E3] bg-white shadow-[0_-8px_32px_rgba(26,26,26,0.12)]"
      >
        <div className="flex shrink-0 flex-col items-center pb-1 pt-2">
          <span className="h-1 w-10 rounded-full bg-[#E3E3E3]" />
        </div>
        <div className="flex shrink-0 items-center justify-between px-4 pb-1 pt-1">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1A1A1A]">Cuenta</p>
          <button type="button" onClick={onCerrar} className="text-[13px] font-medium text-[#1A1A1A]">
            Cerrar
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <MovimientoBolsilloLista
            value={value}
            onElegir={(id) => elegirYCerrar(onElegir, onCerrar, id)}
          />
        </div>
      </div>
    </>,
    document.body
  );
}

export function MovimientoBolsilloSheet(props: Props) {
  const { movil, listo } = useMovil();
  if (!listo) return null;
  return movil ? <HojaMovil {...props} /> : <MenuEscritorio {...props} />;
}
