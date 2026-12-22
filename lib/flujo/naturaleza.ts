/** Naturaleza del movimiento (sin jerga contable). */
export type Naturaleza = 'aporte' | 'gasto' | 'retiro';

export type TipoMovUi = 'entrada' | 'salida' | 'retiro';

export function tagNaturaleza(n: Naturaleza) {
  return `#nat:${n}`;
}

export function leerNaturaleza(descripcion?: string): Naturaleza | null {
  const d = String(descripcion || '');
  if (d.includes('#nat:aporte')) return 'aporte';
  if (d.includes('#nat:retiro')) return 'retiro';
  if (d.includes('#nat:gasto')) return 'gasto';
  return null;
}

export function tipoANaturaleza(t: TipoMovUi): Naturaleza {
  if (t === 'entrada') return 'aporte';
  if (t === 'salida') return 'gasto';
  return 'retiro';
}

export function tituloLimpio(descripcion?: string, fallback = 'Movimiento') {
  const t = String(descripcion || '')
    .replace(/#nat:\w+/g, '')
    .replace(/#amb:\w+/g, '')
    .replace(/#xfer:\S+/g, '')
    .replace(/#cat:\S+/g, '')
    .replace(/#cx[cp]:\S+/g, '')
    .trim();
  return t || fallback;
}

export function esGastoOperativo(descripcion?: string, tipo?: string) {
  if (tipo && tipo !== 'gasto') return false;
  return leerNaturaleza(descripcion) !== 'retiro';
}

export function etiquetaNaturaleza(n: Naturaleza | null, tipo?: string) {
  if (n === 'aporte') return 'Entrada';
  if (n === 'retiro') return 'Retiro';
  if (n === 'gasto') return 'Salida';
  return tipo === 'gasto' ? 'Salida' : 'Entrada';
}

export const TIPOS_MOV: { id: TipoMovUi; label: string }[] = [
  { id: 'entrada', label: 'Entrada' },
  { id: 'salida', label: 'Salida' },
  { id: 'retiro', label: 'Retiro' },
];
