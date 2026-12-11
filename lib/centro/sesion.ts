export async function sesionActiva() {
  try {
    const res = await fetch('/api/sesion', { cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export function limpiarVistaLocal() {
  try {
    localStorage.removeItem('retailos_auth');
    sessionStorage.removeItem('retailos_resumen');
    sessionStorage.removeItem('retailos_pending_sales');
  } catch {
    /* ignore */
  }
}

export async function cerrarSesionLocal() {
  try {
    await fetch('/api/sesion', { method: 'DELETE' });
  } catch {
    /* ignore */
  }
  limpiarVistaLocal();
}
