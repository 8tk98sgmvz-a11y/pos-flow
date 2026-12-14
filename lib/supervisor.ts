const KEY = 'posflow_clave_supervisor';

export function leerClaveSupervisor() {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function guardarClaveSesion(clave: string) {
  try {
    if (clave) sessionStorage.setItem(KEY, clave);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* el navegador puede bloquear la sesión */
  }
}

export function encabezadoSupervisor(): Record<string, string> {
  const clave = leerClaveSupervisor();
  return clave ? { 'x-clave-supervisor': clave } : {};
}

export async function supervisorActiva() {
  try {
    const res = await fetch('/api/supervisor', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.activa);
  } catch {
    return false;
  }
}

export async function validarClaveSupervisor(clave: string) {
  const res = await fetch('/api/supervisor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accion: 'validar', clave }),
  });
  if (!res.ok) return false;
  guardarClaveSesion(clave.trim());
  return true;
}
