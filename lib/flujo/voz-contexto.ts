import { all } from '@/lib/db';

export type ContextoVoz = {
  moneda: 'PEN';
  productos: string[];
  movimientos: string[];
  prompt: string;
};

const cache = new Map<string, { hasta: number; valor: ContextoVoz }>();
const TTL_MS = 45_000;

function limpioNombre(valor: unknown) {
  return String(valor || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

function armarPrompt(productos: string[], movimientos: string[]) {
  const partes = ['Moneda: soles (PEN).'];
  if (productos.length) partes.push(`Productos frecuentes: ${productos.join(', ')}.`);
  if (movimientos.length) partes.push(`Últimos movimientos: ${movimientos.join('; ')}.`);
  return partes.join(' ').slice(0, 420);
}

export async function leerContextoVoz(cuentaId: string): Promise<ContextoVoz> {
  const ahora = Date.now();
  const hit = cache.get(cuentaId);
  if (hit && hit.hasta > ahora) return hit.valor;

  const [vendidos, catalogo, gastos, ingresos] = await Promise.all([
    all<{ nombre: string }>(
      `SELECT nombre FROM venta_items WHERE "cuentaId" = ? GROUP BY nombre ORDER BY SUM(quantity) DESC LIMIT 12`,
      [cuentaId]
    ).catch(() => [] as { nombre: string }[]),
    all<{ nombre: string }>(
      `SELECT nombre FROM productos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC LIMIT 12`,
      [cuentaId]
    ).catch(() => [] as { nombre: string }[]),
    all<{ descripcion: string }>(
      `SELECT descripcion FROM gastos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC LIMIT 6`,
      [cuentaId]
    ).catch(() => [] as { descripcion: string }[]),
    all<{ descripcion: string }>(
      `SELECT descripcion FROM ingresos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC LIMIT 6`,
      [cuentaId]
    ).catch(() => [] as { descripcion: string }[]),
  ]);

  const productos = [...vendidos, ...catalogo]
    .map((fila) => limpioNombre(fila.nombre))
    .filter(Boolean)
    .filter((nombre, i, lista) => lista.indexOf(nombre) === i)
    .slice(0, 12);
  const movimientos = [...gastos, ...ingresos]
    .map((fila) => limpioNombre(fila.descripcion))
    .filter(Boolean)
    .slice(0, 8);

  const valor: ContextoVoz = {
    moneda: 'PEN',
    productos,
    movimientos,
    prompt: armarPrompt(productos, movimientos),
  };
  cache.set(cuentaId, { hasta: ahora + TTL_MS, valor });
  return valor;
}
