import type { DbTx } from '@/lib/db';

export async function registrarAuditoria(
  tx: DbTx,
  input: {
    cuentaId: string;
    usuario: string;
    accion: string;
    entidad: string;
    entidadId?: string;
    detalle?: string;
  }
) {
  await tx.run(
    `INSERT INTO auditoria
      (id, "createdAt", usuario, accion, entidad, "entidadId", detalle, "cuentaId")
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      new Date().toISOString(),
      String(input.usuario || '').trim() || 'sistema',
      String(input.accion || '').trim(),
      String(input.entidad || '').trim(),
      String(input.entidadId || '').trim(),
      String(input.detalle || '').trim(),
      input.cuentaId,
    ]
  );
}
