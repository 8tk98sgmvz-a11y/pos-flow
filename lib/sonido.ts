let ctx: AudioContext | null = null;
let filtroActivo = true;
let ultimoTick = 0;
let naturalezaHasta = 0;

function audio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Silencia solo los sonidos del filtro de fechas. El cobro no cambia. */
export function setSonidoFiltro(activo: boolean) {
  filtroActivo = activo;
}

function puedeFiltro() {
  return filtroActivo && typeof window !== 'undefined';
}

function nota(ac: AudioContext, freq: number, cuando: number, duracion: number, volumen: number) {
  const osc = ac.createOscillator();
  const ganancia = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, cuando);
  ganancia.gain.setValueAtTime(0.0001, cuando);
  ganancia.gain.exponentialRampToValueAtTime(volumen, cuando + 0.018);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  osc.connect(ganancia);
  ganancia.connect(ac.destination);
  osc.start(cuando);
  osc.stop(cuando + duracion + 0.02);
}

function ruido(ac: AudioContext, cuando: number, duracion: number, volumen: number, corte: number) {
  const muestras = Math.max(1, Math.floor(ac.sampleRate * duracion));
  const buffer = ac.createBuffer(1, muestras, ac.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;
  const fuente = ac.createBufferSource();
  const filtro = ac.createBiquadFilter();
  const ganancia = ac.createGain();
  fuente.buffer = buffer;
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(corte, cuando);
  ganancia.gain.setValueAtTime(0.0001, cuando);
  ganancia.gain.exponentialRampToValueAtTime(volumen, cuando + Math.min(0.02, duracion / 3));
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  fuente.connect(filtro);
  filtro.connect(ganancia);
  ganancia.connect(ac.destination);
  fuente.start(cuando);
  fuente.stop(cuando + duracion + 0.02);
}

function naturaleza(sonar: (ac: AudioContext, t: number) => number) {
  if (!puedeFiltro()) return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    if (t < naturalezaHasta) return;
    naturalezaHasta = sonar(ac, t);
  } catch {
    /* el navegador puede bloquear el audio */
  }
}

/** Clic seco de rueda. Como máximo uno cada 70 ms, con una vibración breve si el equipo la permite. */
export function sonarTick() {
  if (!puedeFiltro()) return;
  const ahora = performance.now();
  if (ahora - ultimoTick < 70) return;
  ultimoTick = ahora;
  try {
    const ac = audio();
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const ganancia = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(860, t + 0.02);
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(0.035, t + 0.003);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
    osc.connect(ganancia);
    ganancia.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.04);
    const vibrar = navigator.vibrate;
    if (typeof vibrar === 'function') vibrar.call(navigator, [10]);
  } catch {
    /* sin audio o sin vibración */
  }
}

/** Gota corta al abrir el selector. */
export function sonarAbrirSelector() {
  naturaleza((ac, t) => {
    const osc = ac.createOscillator();
    const ganancia = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.09);
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(0.04, t + 0.012);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(ganancia);
    ganancia.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.13);
    return t + 0.13;
  });
}

/** Dos notas altas y cortas, como un ave pequeña, al confirmar la fecha. */
export function sonarConfirmarFecha() {
  naturaleza((ac, t) => {
    nota(ac, 740, t, 0.09, 0.035);
    nota(ac, 988, t + 0.06, 0.12, 0.028);
    return t + 0.2;
  });
}

/** Brisa muy corta al aplicar el filtro. */
export function sonarAplicarFiltro() {
  naturaleza((ac, t) => {
    ruido(ac, t, 0.22, 0.025, 880);
    nota(ac, 392, t, 0.18, 0.02);
    return t + 0.24;
  });
}

/** Aire breve al vaciar las fechas. */
export function sonarLimpiarFiltro() {
  naturaleza((ac, t) => {
    ruido(ac, t, 0.12, 0.02, 1600);
    return t + 0.14;
  });
}

/** Crea o reanuda el audio dentro de un toque, para que Safari deje sonar el beep. */
export function prepararSonido() {
  if (typeof window === 'undefined') return;
  try {
    audio();
  } catch {
    /* el navegador puede bloquear el audio */
  }
}

/** Beep corto de escáner. Una sola nota, sin cola. */
export function sonarEscaneo() {
  if (typeof window === 'undefined') return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    nota(ac, 1760, t, 0.07, 0.16);
  } catch {
    /* el navegador puede bloquear el audio */
  }
}

/** Tres notas de un acorde mayor, cortas. Suena a campana, no a alarma. */
export function sonarCobro() {
  if (typeof window === 'undefined') return;
  try {
    const ac = audio();
    const t = ac.currentTime;
    nota(ac, 523.25, t, 0.32, 0.07);
    nota(ac, 659.25, t + 0.07, 0.4, 0.055);
    nota(ac, 783.99, t + 0.14, 0.55, 0.04);
  } catch {
    /* el navegador puede bloquear el audio */
  }
}
