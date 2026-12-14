import type { Unidad } from '@/lib/imei';
import { stockEn, type ProductoConteo } from '@/lib/inventario/conteo';
import { leerCodigoVariable } from '@/lib/inventario/codigo-variable';
import type { UbicacionActiva } from '@/lib/inventario/ubicacion';

export type ModoEscaner = 'venta' | 'ingreso' | 'conteo' | 'traslado';

export type Aporte = {
  cantidad: number;
  pesoKg: number;
  importe: number;
  serie?: string;
};

export type LineaSesion = {
  producto: ProductoConteo;
  aportes: Aporte[];
  cantidad: number;
  pesoKg: number;
  importeVariable: number;
  series: string[];
  /** Unidades que ya se guardaron al crear el producto. El ingreso no las suma otra vez. */
  stockYaIncluye: number;
};

export type LecturaOk = {
  ok: true;
  producto: ProductoConteo;
  aporte: Aporte;
  texto: string;
};

export type LecturaPideSerie = {
  ok: true;
  pideSerie: ProductoConteo;
  texto: string;
};

export type LecturaNo = {
  ok: false;
  codigo: string;
  motivo: 'vacio' | 'desconocido' | 'vendida' | 'duplicada' | 'ya-registrada' | 'sin-serie';
  texto: string;
};

export type Lectura = LecturaOk | LecturaPideSerie | LecturaNo;

function clave(v: string) {
  return String(v || '').trim().toLowerCase();
}

function lineaDe(producto: ProductoConteo, aportes: Aporte[], stockYaIncluye: number): LineaSesion {
  const series = aportes.map((a) => a.serie).filter((s): s is string => Boolean(s));
  return {
    producto,
    aportes,
    cantidad: aportes.reduce((n, a) => n + a.cantidad, 0),
    pesoKg: aportes.reduce((n, a) => n + a.pesoKg, 0),
    importeVariable: aportes.reduce((n, a) => n + a.importe, 0),
    series,
    stockYaIncluye,
  };
}

export function esCantidad(linea: LineaSesion) {
  return linea.series.length === 0 && linea.pesoKg === 0 && linea.importeVariable === 0;
}

export function unidadesContadas(linea: LineaSesion) {
  if (linea.series.length) return linea.series.length;
  if (linea.pesoKg > 0) return linea.pesoKg;
  return linea.cantidad;
}

export function totalSesion(lineas: LineaSesion[]) {
  return lineas.reduce((n, l) => n + (l.series.length || l.cantidad || (l.pesoKg > 0 ? 1 : 0)), 0);
}

export function subtotalSesion(lineas: LineaSesion[]) {
  return lineas.reduce((n, l) => {
    if (l.importeVariable > 0) return n + l.importeVariable;
    if (l.pesoKg > 0) return n + l.producto.precio * l.pesoKg;
    return n + l.producto.precio * l.cantidad;
  }, 0);
}

export function precioUnitario(linea: LineaSesion, aporte: Aporte) {
  if (aporte.importe > 0) return aporte.importe;
  return linea.producto.precio;
}

export function agregarAporte(lineas: LineaSesion[], producto: ProductoConteo, aporte: Aporte, stockYaIncluye = 0) {
  const idx = lineas.findIndex((l) => l.producto.id === producto.id);
  if (idx < 0) return [...lineas, lineaDe(producto, [aporte], stockYaIncluye)];
  const actual = lineas[idx];
  const next = lineaDe(actual.producto, [...actual.aportes, aporte], actual.stockYaIncluye);
  const copia = lineas.filter((_, i) => i !== idx);
  copia.push(next);
  return copia;
}

export function deshacerUltimo(lineas: LineaSesion[]) {
  if (!lineas.length) return { lineas, aporte: null as Aporte | null, producto: null as ProductoConteo | null };
  const ultima = lineas[lineas.length - 1];
  const aporte = ultima.aportes[ultima.aportes.length - 1] || null;
  const aportes = ultima.aportes.slice(0, -1);
  const resto = lineas.slice(0, -1);
  if (!aportes.length) return { lineas: resto, aporte, producto: ultima.producto };
  return { lineas: [...resto, lineaDe(ultima.producto, aportes, ultima.stockYaIncluye)], aporte, producto: ultima.producto };
}

export function fijarCantidad(lineas: LineaSesion[], productoId: string, cantidad: number) {
  const qty = Math.max(0, Math.round(cantidad));
  return lineas.flatMap((l) => {
    if (l.producto.id !== productoId || !esCantidad(l)) return [l];
    if (qty <= 0) return [];
    return [lineaDe(l.producto, [{ cantidad: qty, pesoKg: 0, importe: 0 }], l.stockYaIncluye)];
  });
}

export function skusConSerie(unidades: Unidad[]) {
  const set = new Set<string>();
  for (const u of unidades) {
    const sku = clave(u.sku);
    if (sku) set.add(sku);
  }
  return set;
}

function productoDe(catalogo: ProductoConteo[], codigos: string[]) {
  const wanted = new Set(codigos.map(clave).filter(Boolean));
  return catalogo.find((p) => wanted.has(clave(p.barcode)) || wanted.has(clave(p.sku))) || null;
}

export function resolverLectura(input: {
  codigo: string;
  catalogo: ProductoConteo[];
  unidades: Unidad[];
  esperando: ProductoConteo | null;
  lineas: LineaSesion[];
  modo: ModoEscaner;
}): Lectura {
  const codigo = input.codigo.trim();
  if (!codigo) return { ok: false, codigo, motivo: 'vacio', texto: '' };

  const series = new Set(input.lineas.flatMap((l) => l.series.map(clave)));
  const unidad = input.unidades.find((u) => clave(u.codigo) === clave(codigo)) || null;
  const variable = leerCodigoVariable(codigo);
  const local = productoDe(input.catalogo, [codigo, variable?.base || '', variable?.plu || '']);

  if (unidad) {
    const producto = input.catalogo.find((p) => clave(p.sku) === clave(unidad.sku)) || null;
    if (!producto) return { ok: false, codigo, motivo: 'desconocido', texto: 'Código no registrado' };
    if (unidad.estado === 'VENDIDA') {
      return { ok: false, codigo, motivo: 'vendida', texto: 'Esa serie ya se vendió.' };
    }
    if (input.modo === 'ingreso') {
      return { ok: false, codigo, motivo: 'ya-registrada', texto: 'Esa serie ya está en inventario.' };
    }
    return cerrarSerie(producto, unidad.codigo || codigo, series);
  }

  if (local) {
    const serializado = skusConSerie(input.unidades).has(clave(local.sku));
    if (serializado && !variable) {
      return { ok: true, pideSerie: local, texto: `Escanea la serie o IMEI de ${local.nombre}` };
    }
    if (variable?.tipo === 'peso') {
      return {
        ok: true,
        producto: local,
        aporte: { cantidad: 1, pesoKg: variable.valor, importe: 0 },
        texto: `${local.nombre} · ${variable.valor.toFixed(3)} kg`,
      };
    }
    if (variable?.tipo === 'precio') {
      return {
        ok: true,
        producto: local,
        aporte: { cantidad: 1, pesoKg: 0, importe: variable.valor },
        texto: `${local.nombre} · S/ ${variable.valor.toFixed(2)}`,
      };
    }
    return {
      ok: true,
      producto: local,
      aporte: { cantidad: 1, pesoKg: 0, importe: 0 },
      texto: local.nombre,
    };
  }

  if (input.esperando) {
    if (input.modo === 'venta' || input.modo === 'traslado') {
      return { ok: false, codigo, motivo: 'sin-serie', texto: 'Esa serie no está registrada.' };
    }
    return cerrarSerie(input.esperando, codigo, series);
  }
  return { ok: false, codigo, motivo: 'desconocido', texto: 'Código no registrado' };
}

function cerrarSerie(producto: ProductoConteo, serie: string, series: Set<string>): Lectura {
  if (series.has(clave(serie))) {
    return { ok: false, codigo: serie, motivo: 'duplicada', texto: 'Esa serie ya está en esta operación.' };
  }
  return {
    ok: true,
    producto,
    aporte: { cantidad: 1, pesoKg: 0, importe: 0, serie },
    texto: `${producto.nombre} · ${serie}`,
  };
}

export type DiferenciaConteo = {
  id: string;
  nombre: string;
  sistema: number;
  contado: number;
  delta: number;
};

export function diferenciasConteo(lineas: LineaSesion[], ubicacion: UbicacionActiva): DiferenciaConteo[] {
  return lineas.map((l) => {
    const sistema = stockEn(l.producto, ubicacion);
    const contado = unidadesContadas(l);
    return {
      id: l.producto.id,
      nombre: l.producto.nombre,
      sistema,
      contado,
      delta: contado - sistema,
    };
  });
}

export function otraUbicacion(u: UbicacionActiva): UbicacionActiva {
  return u === 'Almacén' ? 'Tienda' : 'Almacén';
}
