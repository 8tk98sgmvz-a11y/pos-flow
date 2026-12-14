/** Dominio público del webhook. En local sale el host de la petición; en Vercel, el dominio real. */
export function origenPublico(headers: { get(name: string): string | null }) {
  const fijo = (process.env.NEXT_PUBLIC_APP_URL || '').trim().replace(/\/$/, '');
  if (fijo) return fijo;

  const host = primero(headers.get('x-forwarded-host') || headers.get('host'));
  if (host) {
    const local = host.startsWith('localhost') || host.startsWith('127.');
    const proto = primero(headers.get('x-forwarded-proto')) || (local ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  const vercel = (process.env.VERCEL_URL || '').trim().replace(/\/$/, '').replace(/^https?:\/\//, '');
  if (vercel) return `https://${vercel}`;
  return '';
}

function primero(valor: string | null) {
  return String(valor || '').split(',')[0].trim();
}
