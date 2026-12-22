import { NextResponse } from 'next/server';
import { mensajeErrorApi } from '@/lib/db';
import { cuentaActual, exigirCuentaId } from '@/lib/cuenta';
import { all, get, run, transaction } from '@/lib/db';
import { registrarAuditoria } from '@/lib/services/server/auditoria';

export const dynamic = 'force-dynamic';

const round = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export async function GET(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const { searchParams } = new URL(request.url);
    const codigo = String(searchParams.get('codigo') || '').trim();
    if (codigo) {
      const row = await get(
        `SELECT * FROM tarjetas_regalo WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
        [cuentaId, codigo]
      );
      return NextResponse.json(row ? [row] : []);
    }
    const rows = await all(
      'SELECT * FROM tarjetas_regalo WHERE "cuentaId" = ? ORDER BY "createdAt" DESC',
      [cuentaId]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/tarjetas-regalo') }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();
    const codigo = String(body.codigo || '').trim().toUpperCase();
    const saldo = Math.max(0, Number(body.saldo || 0));
    if (!codigo) {
      return NextResponse.json({ ok: false, error: 'Código obligatorio' }, { status: 400 });
    }
    if (saldo <= 0) {
      return NextResponse.json({ ok: false, error: 'Saldo debe ser mayor a 0' }, { status: 400 });
    }

    const id = body.id || `tg-${Date.now()}`;
    const createdAt = body.createdAt || new Date().toISOString();

    await transaction(async (tx) => {
      const dup = await tx.get(
        `SELECT id FROM tarjetas_regalo WHERE "cuentaId" = ? AND lower(codigo) = lower(?)`,
        [cuentaId, codigo]
      );
      if (dup) throw new Error('Ese código ya existe');
      await tx.run(
        `INSERT INTO tarjetas_regalo
          (id, "createdAt", codigo, saldo, estado, nota, "cuentaId")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, createdAt, codigo, saldo, String(body.estado || 'ACTIVA'), String(body.nota || '').trim(), cuentaId]
      );
      await registrarAuditoria(tx, {
        cuentaId,
        usuario,
        accion: 'EMITIR_TARJETA',
        entidad: 'tarjeta_regalo',
        entidadId: id,
        detalle: `${codigo} · S/ ${saldo.toFixed(2)}`,
      });
    });

    return NextResponse.json(
      await get('SELECT * FROM tarjetas_regalo WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    const msg = mensajeErrorApi(e, '/api/tarjetas-regalo');
    if (msg.includes('ya existe')) {
      return NextResponse.json({ ok: false, error: 'Ese código ya existe' }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const sesion = await cuentaActual();
    const usuario = String(sesion?.correo || sesion?.nombre || 'tienda');
    const body = await request.json();
    const id = String(body.id || '');
    const codigo = String(body.codigo || '').trim();
    const canjear = Number(body.canjear ?? body.monto ?? NaN);

    // Canje atómico por código o id: valida saldo en servidor.
    if (!Number.isNaN(canjear) && canjear > 0 && (id || codigo)) {
      const monto = round(canjear);
      let result: Record<string, unknown> | undefined;
      await transaction(async (tx) => {
        const card = id
          ? await tx.get<{ id: string; codigo: string; saldo: number; estado: string }>(
              `SELECT id, codigo, saldo, estado FROM tarjetas_regalo WHERE id = ? AND "cuentaId" = ?`,
              [id, cuentaId]
            )
          : await tx.get<{ id: string; codigo: string; saldo: number; estado: string }>(
              `SELECT id, codigo, saldo, estado FROM tarjetas_regalo
               WHERE "cuentaId" = ? AND lower(codigo) = lower(?) LIMIT 1`,
              [cuentaId, codigo]
            );
        if (!card) throw new Error('Tarjeta no encontrada');
        if (String(card.estado).toUpperCase() !== 'ACTIVA') throw new Error('Tarjeta inactiva');
        if (Number(card.saldo || 0) + 1e-9 < monto) throw new Error('Saldo insuficiente');
        const nuevo = round(Number(card.saldo) - monto);
        await tx.run(
          `UPDATE tarjetas_regalo SET saldo = ?, estado = ? WHERE id = ? AND "cuentaId" = ?`,
          [nuevo, nuevo <= 0 ? 'AGOTADA' : 'ACTIVA', card.id, cuentaId]
        );
        await registrarAuditoria(tx, {
          cuentaId,
          usuario,
          accion: 'CANJEAR_TARJETA',
          entidad: 'tarjeta_regalo',
          entidadId: card.id,
          detalle: `${card.codigo} · -S/ ${monto.toFixed(2)} → ${nuevo.toFixed(2)}`,
        });
        result = { ...card, saldo: nuevo, estado: nuevo <= 0 ? 'AGOTADA' : 'ACTIVA' };
      });
      return NextResponse.json(result);
    }

    if (!id) return NextResponse.json({ ok: false, error: 'Falta id' }, { status: 400 });
    if (body.estado) {
      await run(`UPDATE tarjetas_regalo SET estado = ? WHERE id = ? AND "cuentaId" = ?`, [
        String(body.estado),
        id,
        cuentaId,
      ]);
    }
    if (body.saldo != null) {
      await run(`UPDATE tarjetas_regalo SET saldo = ? WHERE id = ? AND "cuentaId" = ?`, [
        Math.max(0, Number(body.saldo)),
        id,
        cuentaId,
      ]);
    }
    return NextResponse.json(
      await get('SELECT * FROM tarjetas_regalo WHERE id = ? AND "cuentaId" = ?', [id, cuentaId])
    );
  } catch (e) {
    return NextResponse.json({ error: mensajeErrorApi(e, '/api/tarjetas-regalo') }, { status: 500 });
  }
}
