'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listarPedidos, marcarPedidoAtendido, type Pedido } from '@/lib/pedidos';
import { onLive } from '@/lib/live';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

export function PedidosScreen() {
  const [rows, setRows] = useState<Pedido[]>([]);

  const load = async () => setRows(await listarPedidos());

  useEffect(() => {
    void load();
    const stop = onLive(() => void load());
    const id = setInterval(() => void load(), 2000);
    return () => {
      stop();
      clearInterval(id);
    };
  }, []);

  const pendientes = rows.filter((r) => r.estado === 'PENDIENTE').length;

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 text-[#1A1A1A]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">Pedidos</h1>
          <p className="mt-1 text-[12px] tabular-nums text-[#616161]">
            {pendientes} pendientes · {rows.length} en total
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/pos"
            className="inline-flex h-9 items-center rounded-[10px] bg-[#F1F2F4] px-3 text-[13px] font-medium"
          >
            POS
          </Link>
          <Link
            href="/pedidos/nuevo"
            className="inline-flex h-9 items-center rounded-[10px] bg-[#1A1A1A] px-3 text-[13px] font-semibold text-white"
          >
            Crear pedido
          </Link>
        </div>
      </header>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        {rows.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-[13px] text-[#616161]">Aún no hay pedidos.</p>
            <Link href="/pedidos/nuevo" className="mt-3 inline-block text-[13px] font-medium text-[#1A1A1A]">
              Crear el primero →
            </Link>
          </div>
        ) : (
          <ul>
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] px-4 py-3.5 first:border-t-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{r.producto}</p>
                  <p className="text-[12px] tabular-nums text-[#616161]">
                    {r.contacto ? `${r.contacto} · ` : ''}
                    {r.sku ? `${r.sku} · ` : ''}
                    {new Date(r.createdAt).toLocaleString('es-PE')}
                  </p>
                  {r.etiquetas ? (
                    <p className="mt-1 text-[11px] text-[#616161]">{r.etiquetas.split(',').join(' · ')}</p>
                  ) : null}
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-[14px] tabular-nums">{soles(r.precio)}</p>
                  {r.estado === 'PENDIENTE' ? (
                    <button
                      type="button"
                      className="mt-1 text-[12px] font-medium text-[#1A1A1A]"
                      onClick={() => void marcarPedidoAtendido(r.id).then(load)}
                    >
                      Marcar atendido
                    </button>
                  ) : (
                    <p className="mt-1 text-[12px] text-[#616161]">{r.estado}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
