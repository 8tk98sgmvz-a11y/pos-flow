export type CriterioCuadre = 'exacto' | 'margen';
export type NivelCristal = 'bajo' | 'medio' | 'alto';

export type Preferencias = {
  izipay: boolean;
  izipayCodigo: string;
  izipayComision: string;
  criterio: CriterioCuadre;
  tolerancia: string;
  arqueoObligatorio: boolean;
  separarDigital: boolean;
  mostrarNombre: boolean;
  sonido: boolean;
  cristal: NivelCristal;
  altoContraste: boolean;
  modoOscuro: boolean;
};

const KEY = 'pos-ajustes';

export const PREFERENCIAS_BASE: Preferencias = {
  izipay: false,
  izipayCodigo: '',
  izipayComision: '3.5',
  criterio: 'exacto',
  tolerancia: '0.00',
  arqueoObligatorio: true,
  separarDigital: true,
  mostrarNombre: true,
  sonido: true,
  cristal: 'medio',
  altoContraste: false,
  modoOscuro: false,
};

export function leerPreferencias(): Preferencias {
  if (typeof window === 'undefined') return PREFERENCIAS_BASE;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...PREFERENCIAS_BASE, ...JSON.parse(raw) } : PREFERENCIAS_BASE;
  } catch {
    return PREFERENCIAS_BASE;
  }
}

export function guardarPreferencias(p: Preferencias) {
  localStorage.setItem(KEY, JSON.stringify(p));
  queueMicrotask(() => window.dispatchEvent(new Event('pos-ajustes')));
}
