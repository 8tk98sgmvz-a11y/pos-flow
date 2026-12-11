import { listarCaja } from '@/lib/caja';
import { money } from '@/lib/money';
import { tagCuenta, type LadoCuenta } from './tag';

export type Abono = { id: string; fecha: string; monto: number; bolsillo: string };

export async function abonosDe(lado: LadoCuenta, id: string): Promise<Abono[]> {
  const tag = tagCuenta(lado, id);
  const rows = await listarCaja();
  return rows
    .filter((m) => m.descripcion.includes(tag))
    .map((m) => ({ id: m.id, fecha: m.createdAt, monto: Number(m.monto || 0), bolsillo: m.canal }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function saldoDe(monto: number, abonos: { monto: number }[]) {
  const pagado = abonos.reduce((acc, a) => acc + Number(a.monto || 0), 0);
  return money(Math.max(0, Number(monto || 0) - pagado));
}

export async function mapaSaldos(lado: LadoCuenta, ids: string[], montos: Record<string, number>) {
  const rows = await listarCaja();
  const out: Record<string, { saldo: number; abonos: Abono[] }> = {};
  for (const id of ids) {
    const tag = tagCuenta(lado, id);
    const abonos = rows
      .filter((m) => m.descripcion.includes(tag))
      .map((m) => ({ id: m.id, fecha: m.createdAt, monto: Number(m.monto || 0), bolsillo: m.canal }));
    out[id] = { abonos, saldo: saldoDe(montos[id] || 0, abonos) };
  }
  return out;
}
