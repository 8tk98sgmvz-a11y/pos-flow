import { leerPreferencias } from '@/lib/ajustes/preferencias';

export type FeedbackEvent =
  | 'scan_success'
  | 'scan_warning'
  | 'stock_commit'
  | 'sale_paid'
  | 'sale_credit'
  | 'close_ok'
  | 'close_mismatch'
  | 'voice_commit';

let ctx: AudioContext | null = null;
let armado = false;

function audio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Safari solo deja sonar si el AudioContext nace dentro de un toque. */
export function prepararFeedback() {
  if (typeof window === 'undefined') return;
  try {
    audio();
  } catch {
    /* el navegador puede bloquear el audio */
  }
}

export function armarFeedback() {
  if (typeof window === 'undefined' || armado) return;
  armado = true;
  const abrir = () => prepararFeedback();
  window.addEventListener('pointerdown', abrir, { passive: true });
}

function sonidoActivo() {
  try {
    return leerPreferencias().sonido;
  } catch {
    return true;
  }
}

/** Dos tonos ascendentes, ~120 ms. El AudioContext ya está desbloqueado en pointerdown. */
export function sonarChime() {
  if (typeof window === 'undefined' || !sonidoActivo()) return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    tonoLimpio(ac, t, 523.25, 0.055, 0.07);
    tonoLimpio(ac, t + 0.06, 783.99, 0.07, 0.06);
  } catch {
    /* Safari puede bloquear el audio hasta el primer toque */
  }
}

function tonoLimpio(ac: AudioContext, cuando: number, freq: number, duracion: number, volumen: number) {
  const osc = ac.createOscillator();
  const ganancia = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, cuando);
  ganancia.gain.setValueAtTime(0.0001, cuando);
  ganancia.gain.exponentialRampToValueAtTime(volumen, cuando + 0.008);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  osc.connect(ganancia);
  ganancia.connect(ac.destination);
  osc.start(cuando);
  osc.stop(cuando + duracion + 0.02);
}

function golpe(
  ac: AudioContext,
  cuando: number,
  freq: number,
  duracion: number,
  volumen: number,
  tipo: OscillatorType = 'triangle'
) {
  const osc = ac.createOscillator();
  const ganancia = ac.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, cuando);
  osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.55), cuando + duracion);
  ganancia.gain.setValueAtTime(0.0001, cuando);
  ganancia.gain.exponentialRampToValueAtTime(volumen, cuando + 0.004);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  osc.connect(ganancia);
  ganancia.connect(ac.destination);
  osc.start(cuando);
  osc.stop(cuando + duracion + 0.01);
}

function salidaFuerte(ac: AudioContext) {
  const comp = ac.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-10, ac.currentTime);
  comp.knee.setValueAtTime(4, ac.currentTime);
  comp.ratio.setValueAtTime(16, ac.currentTime);
  comp.attack.setValueAtTime(0.001, ac.currentTime);
  comp.release.setValueAtTime(0.08, ac.currentTime);
  const makeup = ac.createGain();
  makeup.gain.setValueAtTime(2.4, ac.currentTime);
  comp.connect(makeup);
  makeup.connect(ac.destination);
  return comp;
}

function beepFuerte(ac: AudioContext, cuando: number, freq: number, duracion: number, volumen: number) {
  const salida = salidaFuerte(ac);
  const ganancia = ac.createGain();
  ganancia.gain.setValueAtTime(0.0001, cuando);
  ganancia.gain.exponentialRampToValueAtTime(Math.min(1, volumen), cuando + 0.003);
  ganancia.gain.setValueAtTime(Math.min(1, volumen), cuando + duracion * 0.78);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  ganancia.connect(salida);
  for (const desfase of [0, 7]) {
    const osc = ac.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq + desfase, cuando);
    osc.connect(ganancia);
    osc.start(cuando);
    osc.stop(cuando + duracion + 0.02);
  }
}

let haptico: HTMLLabelElement | null = null;

function vibrar(patron: number | number[]) {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(patron);
}

/** Toque corto al girar la rueda de zoom o encender la linterna. */
export function vibrarToque() {
  if (typeof window === 'undefined') return;
  vibrar(8);
  hapticoIOS();
}

/** Marca del dial de zoom: vibración en Android; en iPhone, tick de audio muy suave. */
export function tickZoom() {
  if (typeof window === 'undefined') return;
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(8);
    return;
  }
  hapticoIOS();
  if (!sonidoActivo()) return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const ganancia = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1860, t);
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(0.035, t + 0.004);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
    osc.connect(ganancia);
    ganancia.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  } catch {
    /* Safari puede bloquear el audio hasta el primer toque */
  }
}

/** Clic audible y vibración: cambio de ubicación y cada toque de ingreso. */
export function feedbackToque() {
  if (typeof window === 'undefined') return;
  vibrarToque();
  if (!sonidoActivo()) return;
  try {
    const ac = audio();
    beepFuerte(ac, ac.currentTime, 1480, 0.055, 0.72);
  } catch {
    /* sin audio */
  }
}

/** iPhone no expone navigator.vibrate. El interruptor nativo de iOS 17.4+ dispara el Taptic. */
function hapticoIOS() {
  if (typeof document === 'undefined') return;
  try {
    if (!haptico) {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.setAttribute('inert', '');
      label.style.cssText =
        'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.setAttribute('aria-hidden', 'true');
      input.setAttribute('tabindex', '-1');
      input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
      haptico = label;
    }
    haptico.click();
  } catch {
    /* el teléfono no entrega háptica web */
  }
}

function vibrarEscaneo() {
  vibrar([220, 50, 280, 40, 360]);
  hapticoIOS();
  window.setTimeout(hapticoIOS, 70);
  window.setTimeout(hapticoIOS, 150);
}

function flash(evento: FeedbackEvent) {
  const root = document.documentElement;
  root.dataset.feedback = evento;
  window.setTimeout(() => {
    if (root.dataset.feedback === evento) delete root.dataset.feedback;
  }, 180);
}

/** Clic, golpe o alerta. No suena en la navegación: solo lo llaman las acciones de caja e inventario. */
export function triggerFeedback(evento: FeedbackEvent) {
  if (typeof window === 'undefined') return;
  flash(evento);
  const alerta = evento === 'scan_warning' || evento === 'sale_credit' || evento === 'close_mismatch';
  if (evento === 'scan_success') vibrarEscaneo();
  else vibrar(alerta ? [28, 40, 28] : evento === 'stock_commit' ? [28] : [12]);
  if (!sonidoActivo()) return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    if (evento === 'scan_success') {
      beepFuerte(ac, t, 1760, 0.12, 1);
      beepFuerte(ac, t + 0.13, 2340, 0.16, 1);
      beepFuerte(ac, t + 0.3, 2790, 0.18, 1);
    }
    else if (evento === 'scan_warning') {
      golpe(ac, t, 420, 0.04, 0.08, 'square');
      golpe(ac, t + 0.07, 420, 0.04, 0.08, 'square');
    } else if (evento === 'stock_commit') golpe(ac, t, 140, 0.09, 0.12, 'sine');
    else if (evento === 'sale_paid') {
      golpe(ac, t, 660, 0.06, 0.06, 'sine');
      golpe(ac, t + 0.05, 880, 0.08, 0.05, 'sine');
    } else if (evento === 'sale_credit') {
      golpe(ac, t, 520, 0.07, 0.06, 'triangle');
      golpe(ac, t + 0.09, 390, 0.1, 0.05, 'triangle');
    } else if (evento === 'close_ok') golpe(ac, t, 740, 0.08, 0.06, 'sine');
    else if (evento === 'voice_commit') {
      golpe(ac, t, 620, 0.05, 0.06, 'sine');
      golpe(ac, t + 0.05, 920, 0.08, 0.05, 'sine');
    } else {
      golpe(ac, t, 280, 0.06, 0.09, 'square');
      golpe(ac, t + 0.09, 220, 0.08, 0.09, 'square');
    }
  } catch {
    /* sin audio */
  }
}
