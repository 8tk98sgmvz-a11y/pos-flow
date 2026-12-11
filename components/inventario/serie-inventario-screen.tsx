'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  aplicarStockDesdeSeries,
  listarUnidades,
  registrarUnidad,
  type Unidad,
} from '@/lib/imei';
import { onLive } from '@/lib/live';
import { AppShell } from '@/components/dashboard/dashboard-shell';

type Feedback = { kind: 'ok' | 'err'; text: string } | null;
type Tab = 'todos' | 'activo' | 'borrador' | 'archivado';

const TABS: { id: Tab; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'activo', label: 'Activo' },
  { id: 'borrador', label: 'Borrador' },
  { id: 'archivado', label: 'Archivado' },
];

export function SerieInventarioScreen() {
  const search = useSearchParams();
  const ingreso = search.get('ingreso') === '1';
  const skuRef = useRef<HTMLInputElement>(null);
  const codigoRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<Unidad[]>([]);
  const [sku, setSku] = useState('');
  const [codigo, setCodigo] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('todos');
  const [ordenar, setOrdenar] = useState<'reciente' | 'sku'>('reciente');
  const [busy, setBusy] = useState(false);
  const [cuadrando, setCuadrando] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const load = async () => setRows(await listarUnidades());

  useEffect(() => {
    void load();
    const stop = onLive(() => void load());
    const id = setInterval(() => void load(), 2000);
    return () => {
      stop();
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    skuRef.current?.focus();
  }, [ingreso]);

  const enTienda = useMemo(() => rows.filter((r) => r.estado === 'EN_TIENDA').length, [rows]);

  const filtradas = useMemo(() => {
    let list = rows;
    if (tab === 'activo') list = list.filter((r) => r.estado === 'EN_TIENDA');
    if (tab === 'archivado') list = list.filter((r) => r.estado === 'VENDIDA');
    if (tab === 'borrador') list = [];
    const s = q.trim().toLowerCase();
    if (s) {
      list = list.filter(
        (r) =>
          String(r.sku || '').toLowerCase().includes(s) ||
          String(r.codigo || '').toLowerCase().includes(s)
      );
    }
    if (ordenar === 'sku') {
      return [...list].sort((a, b) => String(a.sku).localeCompare(String(b.sku)));
    }
    return list;
  }, [rows, q, tab, ordenar]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const s = sku.trim();
    const c = codigo.trim();
    if (!s || !c) {
      setFeedback({ kind: 'err', text: 'Escribe SKU y código.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await registrarUnidad(s, c);
      setCodigo('');
      setFeedback({ kind: 'ok', text: ingreso ? 'Unidad ingresada por lote' : 'Unidad cargada' });
      await load();
      codigoRef.current?.focus();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'No se pudo cargar' });
    } finally {
      setBusy(false);
    }
  }

  async function cuadrar() {
    setCuadrando(true);
    try {
      const n = await aplicarStockDesdeSeries();
      await load();
      setFeedback({
        kind: 'ok',
        text: n === 0 ? 'Stock ya coincidía con series.' : `Stock actualizado en ${n} producto(s).`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'No se pudo cuadrar el stock' });
    } finally {
      setCuadrando(false);
    }
  }

  return (
    <AppShell
      title={ingreso ? 'Órdenes de compra' : 'Inventario'}
      action={
        <div className="flex items-center gap-2">
          <Link
            href="/escanear-inventario"
            className="inline-flex h-8 items-center rounded-[10px] bg-[#F1F2F4] px-3 text-[12px] font-medium text-[#1A1A1A]"
          >
            Escanear
          </Link>
          <button
            type="button"
            onClick={() => void cuadrar()}
            disabled={cuadrando}
            className="inline-flex h-8 items-center rounded-[10px] bg-[#1A1A1A] px-3 text-[12px] font-semibold text-white disabled:opacity-40"
          >
            {cuadrando ? '…' : 'Cuadrar'}
          </button>
        </div>
      }
    >
      <div className="mx-auto w-full max-w-3xl space-y-4 text-[#1A1A1A]">
        <div>
          <p className="text-[12px] tabular-nums text-[#616161]">
            <span className="text-[#008060]">●</span> {enTienda} en tienda · {rows.length} registradas
          </p>
        </div>

        <form onSubmit={onSubmit} className="rounded-[14px] border border-[#E3E3E3] bg-white p-4">
          <p className="text-[14px] font-semibold tracking-[-0.01em]">Carga rápida</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.3fr_auto] sm:items-end">
            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#616161]">SKU del producto</span>
              <input
                ref={skuRef}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    codigoRef.current?.focus();
                  }
                }}
                className="h-10 w-full rounded-[10px] border border-[#E3E3E3] px-3 font-mono text-[13px] tabular-nums outline-none focus:border-[#1A1A1A]"
                placeholder="SKU"
                autoComplete="off"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[12px] text-[#616161]">Código / IMEI / Serie</span>
              <input
                ref={codigoRef}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#E3E3E3] px-3 font-mono text-[13px] tabular-nums outline-none focus:border-[#1A1A1A]"
                placeholder="Código"
                autoComplete="off"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="h-10 rounded-[10px] bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
            >
              {busy ? '…' : ingreso ? 'Ingreso por lote' : 'Cargar unidad'}
            </button>
          </div>
          {feedback ? (
            <p
              className={`mt-3 text-[13px] ${
                feedback.kind === 'ok' ? 'text-[#008060]' : 'text-[#d92d20]'
              }`}
            >
              {feedback.text}
            </p>
          ) : null}
        </form>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#616161]"
                aria-hidden
              >
                <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M16.5 16.5L21 21"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar SKU o código…"
                className="h-10 w-full rounded-[10px] border border-[#E3E3E3] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-[#1A1A1A]"
              />
            </div>
            <label className="flex shrink-0 items-center gap-2 text-[12px] text-[#616161]">
              <span>Ordenar por</span>
              <select
                value={ordenar}
                onChange={(e) => setOrdenar(e.target.value === 'sku' ? 'sku' : 'reciente')}
                className="h-9 rounded-[10px] border border-[#E3E3E3] bg-white px-2.5 text-[13px] text-[#1A1A1A]"
              >
                <option value="reciente">Más reciente</option>
                <option value="sku">SKU</option>
              </select>
            </label>
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 shrink-0 rounded-full px-3.5 text-[12px] font-medium ${
                  tab === t.id
                    ? 'bg-[#F1F2F4] text-[#1A1A1A]'
                    : 'text-[#616161] hover:bg-[#F1F2F4]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
          <div className="hidden border-b border-[#E3E3E3] px-4 py-2.5 text-[12px] font-medium text-[#616161] sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_7rem] sm:gap-4">
            <span>SKU</span>
            <span>Código</span>
            <span>Estado</span>
          </div>
          {filtradas.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-[#616161]">
              {tab === 'borrador' ? 'Sin borradores.' : 'Ninguna unidad coincide.'}
            </div>
          ) : (
            <ul>
              {filtradas.map((r) => {
                const activo = r.estado === 'EN_TIENDA';
                return (
                  <li
                    key={r.id}
                    className="grid gap-1 border-t border-[#E3E3E3] px-4 py-3.5 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_7rem] sm:items-center sm:gap-4"
                  >
                    <p className="truncate font-mono text-[13px] font-medium tabular-nums">{r.sku}</p>
                    <p className="truncate font-mono text-[13px] tabular-nums text-[#616161]">
                      {r.codigo}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[12px]">
                      <span className={activo ? 'text-[#008060]' : 'text-[#616161]'}>●</span>
                      <span className="tabular-nums text-[#616161]">
                        {activo ? 'Activo' : 'Vendida'}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
