function fmt(n: number) {
  return n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function montoCentro(n: number) {
  return fmt(n);
}

export function notaCaja(
  ventasHoy: number,
  arqueoHoy: { declarado: number; diferencia: number } | null,
  digitalHoy: number,
  fiadosHoy: number
) {
  if (ventasHoy > 0 && !arqueoHoy) return 'Falta contar caja';
  if (arqueoHoy && arqueoHoy.diferencia !== 0) {
    const d = arqueoHoy.diferencia;
    return d > 0 ? `Sobra S/ ${fmt(d)}` : `Falta S/ ${fmt(Math.abs(d))}`;
  }
  if (arqueoHoy) return 'Caja cuadrada';
  const fiados = fiadosHoy > 0 ? ` · ${fiadosHoy} fiados por cobrar` : '';
  return `Digital S/ ${fmt(digitalHoy)}${fiados}`;
}

export function cajaEnAlerta(
  ventasHoy: number,
  arqueoHoy: { declarado: number; diferencia: number } | null
) {
  return (ventasHoy > 0 && !arqueoHoy) || (arqueoHoy != null && arqueoHoy.diferencia !== 0);
}
