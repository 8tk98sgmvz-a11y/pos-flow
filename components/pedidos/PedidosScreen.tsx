'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { onLive } from '@/lib/live';
import { marcarPedidoAtendido } from '@/lib/pedidos';
import {
  filtrarOrdenes,
  listarOrdenesHub,
  type OrdenHub,
  type OrdenTab,
} from '@/lib/services/pedidos-hub';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

const TABS: { id: OrdenTab; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'pagados', label: 'Pagados' },
  { id: 'fiados', label: 'Fiados / Pendientes' },
  { id: 'devoluciones', label: 'Devoluciones' },
];

export function PedidosScreen() {
  const [rows, setRows] = useState<OrdenHub[]>([]);
  const [tab, setTab] = useState<OrdenTab>('todos');
  const [q, setQ] = useState('');

  const load = async () => setRows(await listarOrdenesHub());

  useEffect(() => {
    void load();
    return onLive(() => void load());
  }, []);

  const filtradas = useMemo(() => {
    let list = filtrarOrdenes(rows, tab);
    const s = q.trim().toLowerCase();
    if (s) {
      list = list.filter(
        (r) =>
          r.titulo.toLowerCase().includes(s) ||
          r.meta.toLowerCase().includes(s) ||
          r.id.toLowerCase().includes(s)
      );
    }
    return list;
  }, [rows, tab, q]);

  const fiadosN = rows.filter((r) => r.tab === 'fiados').length;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 text-[#1A1A1A]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] tabular-nums text-[#616161]">
          {fiadosN} fiados/pendientes · {rows.length} en total
        </p>
        <div className="flex gap-2">
          <Link
            href="/pos"
            className="inline-flex h-9 items-center rounded-xl bg-[#F1F2F4] px-3 text-[13px] font-medium"
          >
            POS
          </Link>
          <Link
            href="/pedidos/nuevo"
            className="inline-flex h-9 items-center rounded-xl bg-[#1A1A1A] px-3 text-[13px] font-semibold text-white"
          >
            Crear pedido
          </Link>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar pedido, cliente o ID…"
          className="h-10 w-full max-w-md rounded-xl border border-[#E3E3E3] bg-white px-3 text-[13px] outline-none focus:border-[#1A1A1A]"
        />
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 shrink-0 rounded-full px-3 text-[12px] font-medium ${
                tab === t.id ? 'bg-[#F1F2F4] text-[#1A1A1A]' : 'text-[#616161] hover:bg-[#F1F2F4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
        {filtradas.length === 0 ? (
          <div className="px-4 py-12 text-center text-[13px] text-[#616161]">Sin resultados.</div>
        ) : (
          <ul>
            {filtradas.map((r) => (
              <li
                key={`${r.kind}-${r.id}`}
                className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] px-4 py-3.5 first:border-t-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{r.titulo}</p>
                  <p className="text-[12px] tabular-nums text-[#616161]">
                    {r.meta || new Date(r.createdAt).toLocaleString('es-PE')}
                  </p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-wide text-[#616161]">
                    {r.estado} · {r.kind}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold tabular-nums">{soles(r.monto)}</p>
                  {r.kind === 'pedido' && r.estado === 'PENDIENTE' ? (
                    <button
                      type="button"
                      className="mt-1 text-[12px] font-medium text-[#1A1A1A]"
                      onClick={() => void marcarPedidoAtendido(r.id).then(load)}
                    >
                      Marcar atendido
                    </button>
                  ) : r.tab === 'fiados' ? (
                    <Link href="/cuentas?tab=cobrar" className="mt-1 block text-[12px] font-medium">
                      Cobrar abono ›
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
