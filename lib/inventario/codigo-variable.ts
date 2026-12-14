/** Etiqueta de balanza: EAN-13 con prefijo 20–29. 20–24 traen precio; 25–29 traen peso. */
export type CodigoVariable = {
  codigo: string;
  base: string;
  plu: string;
  tipo: 'precio' | 'peso';
  /** Precio en soles o peso en kilogramos. */
  valor: number;
};

export function leerCodigoVariable(raw: string): CodigoVariable | null {
  const codigo = String(raw || '').replace(/\s/g, '');
  if (!/^\d{13}$/.test(codigo)) return null;
  const prefijo = Number(codigo.slice(0, 2));
  if (prefijo < 20 || prefijo > 29) return null;
  const plu = codigo.slice(2, 7);
  const carga = Number(codigo.slice(7, 12));
  if (!Number.isFinite(carga)) return null;
  const tipo = prefijo <= 24 ? 'precio' : 'peso';
  const valor = tipo === 'precio' ? carga / 100 : carga / 1000;
  return { codigo, base: codigo.slice(0, 7), plu, tipo, valor };
}
