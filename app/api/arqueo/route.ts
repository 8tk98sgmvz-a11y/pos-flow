import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { all, run } from '@/lib/db';
import { diaNegocio, efectivoDeVenta, money } from '@/lib/money';
import { exigirSupervisor } from '@/lib/services/server/supervisor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const rows = await all('SELECT * FROM arqueos WHERE "cuentaId" = ? ORDER BY "createdAt" DESC', [cuentaId]);
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const deny = await exigirSupervisor(request, cuentaId);
    if (deny) return deny;
    const body = await request.json();
    const declarado = money(Number(body.declarado || 0));
    const sistema = await efectivoDelDia(cuentaId);
    const diferencia = money(declarado - sistema);
    const resultado = Math.abs(diferencia) < 0.009 ? 'exacto' : diferencia > 0 ? 'sobrante' : 'faltante';

    const id = `arq-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await run(
      `INSERT INTO arqueos (id, "createdAt", declarado, sistema, diferencia, "cuentaId")
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, createdAt, declarado, sistema, diferencia, cuentaId]
    );

    return NextResponse.json({ ok: true, id, declarado, sistema, diferencia, resultado });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

async function efectivoDelDia(cuentaId: string) {
  const day = diaNegocio();
  const hoy = (iso?: string) => diaNegocio(iso) === day;
  const ventas = await all<{ canal?: string; montoTotal?: number; estado?: string; partes?: string; createdAt?: string }>(
    `SELECT canal, "montoTotal", estado, partes, "createdAt" FROM ventas WHERE "cuentaId" = ?`,
    [cuentaId]
  );
  const ingresos = await all<{ monto?: number; canal?: string; createdAt?: string }>(
    `SELECT monto, canal, "createdAt" FROM ingresos WHERE "cuentaId" = ?`,
    [cuentaId]
  );
  const gastos = await all<{ monto?: number; canal?: string; createdAt?: string }>(
    `SELECT monto, canal, "createdAt" FROM gastos WHERE "cuentaId" = ?`,
    [cuentaId]
  );
  const ventaE = ventas.filter((v) => hoy(v.createdAt)).reduce((acc, v) => acc + efectivoDeVenta(v), 0);
  const ing = ingresos
    .filter((i) => hoy(i.createdAt) && String(i.canal || 'EFECTIVO').toUpperCase() === 'EFECTIVO')
    .reduce((acc, i) => acc + Number(i.monto || 0), 0);
  const gas = gastos
    .filter((g) => hoy(g.createdAt) && String(g.canal || 'EFECTIVO').toUpperCase() === 'EFECTIVO')
    .reduce((acc, g) => acc + Number(g.monto || 0), 0);
  return money(ventaE + ing - gas);
}
