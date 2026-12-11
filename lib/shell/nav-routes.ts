/** Rutas del dock y coincidencia activa (isla). */

export function rutaActiva(path: string, href: string) {
  if (href === '/') return path === '/';
  if (href === '/pos') {
    return (
      path === '/pos' ||
      path.startsWith('/pos/') ||
      path === '/pedidos' ||
      path.startsWith('/pedidos/')
    );
  }
  if (href === '/pedidos') {
    return path === '/pedidos' || path.startsWith('/pedidos/') || path === '/pos' || path.startsWith('/pos/');
  }
  if (href === '/serie') {
    return (
      path === '/serie' ||
      path.startsWith('/serie/') ||
      path.startsWith('/escanear-inventario') ||
      path === '/transferencias'
    );
  }
  if (href === '/flujo-de-caja') {
    return path === '/flujo-de-caja' || path.startsWith('/flujo-de-caja/') || path === '/arqueo';
  }
  if (href === '/ajustes') return path === '/ajustes' || path.startsWith('/ajustes/');
  if (href === '/etiquetas') return path === '/etiquetas' || path.startsWith('/etiquetas/');
  return path === href || path.startsWith(`${href}/`);
}
