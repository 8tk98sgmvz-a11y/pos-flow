export async function sesionActiva() {
  try {
    const { fetchRed } = await import('@/lib/red');
    const res = await fetchRed('/api/sesion', { cache: 'no-store', timeoutMs: 20000, reintentos: 1 });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const { guardarSesionLocal } = await import('@/lib/sesion-local');
      guardarSesionLocal(String(data.nombre || ''));
      return true;
    }
    if (res.status === 401) return false;
  } catch {
    /* si el internet falla, vale la sesión guardada en el equipo */
  }
  const { leerSesionLocal } = await import('@/lib/sesion-local');
  return !!leerSesionLocal();
}

export function limpiarVistaLocal() {
  try {
    localStorage.removeItem('retailos_auth');
    sessionStorage.removeItem('retailos_resumen');
    sessionStorage.removeItem('retailos_pending_sales');
    localStorage.removeItem('retailos_resumen');
  } catch {
    /* ignore */
  }
  void import('@/lib/sesion-local').then((m) => m.borrarSesionLocal());
}

export async function cerrarSesionLocal() {
  try {
    await fetch('/api/sesion', { method: 'DELETE' });
  } catch {
    /* ignore */
  }
  limpiarVistaLocal();
}
