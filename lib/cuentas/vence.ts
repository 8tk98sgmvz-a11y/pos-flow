import { money } from '@/lib/money';

export type TonoVence = 'warn' | 'danger' | 'muted';

/** Si no hay vencimiento, asume plazo de N días desde el alta. */
export function fechaTope(iso?: string, dias = 7) {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  d.setDate(d.getDate() + dias);
  return d.toISOString();
}

export function etiquetaVence(iso?: string): { texto: string; tono: TonoVence } {
  if (!iso) return { texto: 'Sin fecha', tono: 'muted' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { texto: 'Sin fecha', tono: 'muted' };
  const hoy = new Date();
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const b = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const diff = Math.round((a - b) / 86_400_000);
  if (diff === 0) return { texto: 'Vence hoy', tono: 'warn' };
  if (diff < 0) {
    const n = Math.abs(diff);
    return { texto: `Hace ${n} día${n === 1 ? '' : 's'} (Vencido)`, tono: 'danger' };
  }
  return { texto: `Vence en ${diff} día${diff === 1 ? '' : 's'}`, tono: 'muted' };
}

export function esVencida(iso?: string) {
  return etiquetaVence(iso).tono === 'danger';
}

export function totalVencido(
  rows: { id: string; monto: number; fecha?: string }[],
  saldos: Record<string, number>
) {
  return money(
    rows.reduce((acc, r) => {
      if (!esVencida(r.fecha)) return acc;
      return acc + (saldos[r.id] ?? Number(r.monto || 0));
    }, 0)
  );
}
