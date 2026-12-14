/** Patrones Code 128 (0–106). El último es el stop, de 7 módulos. */
const PATRONES = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

/** SVG de Code 128, juego B. Vacío si el texto no tiene caracteres imprimibles. */
export function svgCode128(texto: string): string {
  const chars = [...String(texto || '')].filter((ch) => {
    const c = ch.charCodeAt(0);
    return c >= 32 && c <= 126;
  });
  if (!chars.length || PATRONES.length !== 107) return '';
  const valores = chars.map((ch) => ch.charCodeAt(0) - 32);
  let suma = 104;
  valores.forEach((v, i) => {
    suma += v * (i + 1);
  });
  const codigos = [104, ...valores, suma % 103, 106];
  let x = 12;
  const rects: string[] = [];
  for (const codigo of codigos) {
    const patron = PATRONES[codigo];
    if (!patron) return '';
    let barra = true;
    for (const ancho of patron) {
      const w = Number(ancho);
      if (barra) rects.push(`<rect x="${x}" y="0" width="${w}" height="46" fill="#111"/>`);
      x += w;
      barra = !barra;
    }
  }
  x += 12;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 46" preserveAspectRatio="none" width="100%" height="100%">${rects.join('')}</svg>`;
}
