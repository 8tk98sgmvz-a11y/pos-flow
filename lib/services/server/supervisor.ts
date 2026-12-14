import { NextResponse } from 'next/server';
import { claveValida, hashClave } from '@/lib/clave';
import { get, run } from '@/lib/db';

const HEADER = 'x-clave-supervisor';

export async function supervisorActiva(cuentaId: string) {
  const row = await get<{ hash: string }>(`SELECT hash FROM claves_supervisor WHERE "cuentaId" = ?`, [cuentaId]);
  return Boolean(row?.hash);
}

export async function guardarClaveSupervisor(cuentaId: string, clave: string, actual = '') {
  const limpia = String(clave || '').trim();
  if (limpia.length < 4) throw new Error('La clave necesita 4 caracteres');
  const row = await get<{ hash: string }>(`SELECT hash FROM claves_supervisor WHERE "cuentaId" = ?`, [cuentaId]);
  if (row?.hash && !claveValida(String(actual || '').trim(), row.hash)) {
    throw new Error('La clave actual no coincide');
  }
  const ahora = new Date().toISOString();
  if (row) {
    await run(`UPDATE claves_supervisor SET hash = ?, "updatedAt" = ? WHERE "cuentaId" = ?`, [
      hashClave(limpia),
      ahora,
      cuentaId,
    ]);
  } else {
    await run(`INSERT INTO claves_supervisor ("cuentaId", hash, "updatedAt") VALUES (?, ?, ?)`, [
      cuentaId,
      hashClave(limpia),
      ahora,
    ]);
  }
}

export async function claveSupervisorValida(cuentaId: string, clave: string) {
  const row = await get<{ hash: string }>(`SELECT hash FROM claves_supervisor WHERE "cuentaId" = ?`, [cuentaId]);
  if (!row?.hash) return true;
  return claveValida(String(clave || '').trim(), row.hash);
}

/** Si hay clave configurada, la acción sensible tiene que traerla. Si no hay clave, sigue. */
export async function exigirSupervisor(request: Request, cuentaId: string) {
  const row = await get<{ hash: string }>(`SELECT hash FROM claves_supervisor WHERE "cuentaId" = ?`, [cuentaId]);
  if (!row?.hash) return null;
  const clave = request.headers.get(HEADER) || '';
  if (!claveValida(clave.trim(), row.hash)) {
    return NextResponse.json({ error: 'Pide la clave de supervisor' }, { status: 403 });
  }
  return null;
}
