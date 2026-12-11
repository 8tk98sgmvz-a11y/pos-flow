export function subtituloFlujo(loading: boolean, movimientos: number, cobradas: number, fiadosN: number) {
  if (loading) return 'Cargando…';
  return `${movimientos} movimientos · ${cobradas} cobradas · ${fiadosN} fiados`;
}
