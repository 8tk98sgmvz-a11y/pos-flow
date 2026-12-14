/** Coincidencia de ruta activa (Admin + POS). */

export function rutaActiva(path: string, href: string) {
  const base = href.split('?')[0];
  if (base === '/') return path === '/';
  if (base === '/pos') return path === '/pos' || path.startsWith('/pos/');
  if (base === '/pedidos') return path === '/pedidos' || path.startsWith('/pedidos/');
  if (base === '/productos') {
    return (
      path === '/productos' ||
      path.startsWith('/productos/') ||
      path === '/serie' ||
      path.startsWith('/serie/') ||
      path.startsWith('/escanear-inventario') ||
      path === '/transferencias' ||
      path === '/tarjetas-regalo' ||
      path === '/descuentos' ||
      path === '/etiquetas'
    );
  }
  if (base === '/cuentas') {
    return path === '/cuentas' || path.startsWith('/cuentas') || path.startsWith('/cuentas-por-');
  }
  if (base === '/flujo-de-caja/finanzas') {
    return (
      path.startsWith('/flujo-de-caja') ||
      path === '/arqueo' ||
      path === '/reportes' ||
      path.startsWith('/reportes/')
    );
  }
  if (base === '/flujo-de-caja') {
    return path === '/flujo-de-caja' || path.startsWith('/flujo-de-caja/') || path === '/arqueo';
  }
  if (base === '/ajustes') return path === '/ajustes' || path.startsWith('/ajustes/');
  return path === base || path.startsWith(`${base}/`);
}
