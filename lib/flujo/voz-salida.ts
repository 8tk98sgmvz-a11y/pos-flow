import { leerPreferencias } from '@/lib/ajustes/preferencias';
import type { LecturaVoz } from '@/lib/flujo/intencion-voz';

let hablando = false;

function vozActiva() {
  try {
    return leerPreferencias().sonido;
  } catch {
    return true;
  }
}

function vozEs() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voces = window.speechSynthesis.getVoices();
  return (
    voces.find((v) => v.lang.toLowerCase().startsWith('es-pe')) ||
    voces.find((v) => v.lang.toLowerCase().startsWith('es')) ||
    null
  );
}

export function estaHablando() {
  return hablando;
}

export function cancelarHabla() {
  hablando = false;
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}

export function hablarCorto(texto: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !vozActiva()) return;
  const frase = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!frase) return;
  cancelarHabla();
  const utter = new SpeechSynthesisUtterance(frase);
  utter.lang = 'es-PE';
  utter.rate = 1.04;
  utter.pitch = 1;
  const voz = vozEs();
  if (voz) utter.voice = voz;
  hablando = true;
  utter.onend = () => {
    hablando = false;
  };
  utter.onerror = () => {
    hablando = false;
  };
  window.speechSynthesis.speak(utter);
}

function montoCorto(monto: number | null) {
  if (monto == null) return '';
  return Number.isInteger(monto) ? `${monto} soles` : `${monto.toFixed(2)} soles`;
}

export function fraseDeLectura(lectura: LecturaVoz) {
  if (lectura.accion === 'abrir_cierre') return 'Abre el cierre de caja.';
  if (lectura.accion === 'abrir_caja') return 'La devolución se hace en caja.';
  if (lectura.accion === 'solo_ruc') return 'Ese RUC no es un monto.';
  if (lectura.missing_fields.includes('amount') || lectura.risk_flags.includes('ambiguedad_monto')) {
    return 'Confirma el monto.';
  }
  if (lectura.risk_flags.includes('monto_alto')) return `Confirma ${montoCorto(lectura.monto)}.`;
  if (lectura.accion === 'confirmar') return 'Falta un dato.';
  return '';
}

export function fraseDeAsiento(lectura: LecturaVoz) {
  if (lectura.intent === 'TRANSFER') return 'Transferencia lista.';
  const monto = montoCorto(lectura.monto);
  return monto ? `Listo. ${monto}.` : 'Listo.';
}
