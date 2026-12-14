'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { useInventarioOps } from '@/hooks/useInventarioOps';
import type { Transferencia } from '@/lib/transferencias';

export default function TransferenciasPage() {
  const { transferir, listar, busy: hookBusy } = useInventarioOps();
  const [rows, setRows] = useState<Transferencia[]>([]);
  const [origen, setOrigen] = useState('Tienda');
  const [destino, setDestino] = useState('Almacén');
  const [sku, setSku] = useState('');
  const [codigo, setCodigo] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [nota, setNota] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => setRows((await listar()) as Transferencia[]);

  useEffect(() => {
    void load();
    return onLive(() => void load());
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await transferir({
        origen,
        destino,
        sku,
        codigo,
        cantidad: Number(cantidad) || 1,
        nota,
      });
      setCodigo('');
      setSku('');
      setNota('');
      setCantidad('1');
      setMsg('Transferencia registrada · stock actualizado');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }
  const blocked = busy || hookBusy;

  return (
    <div className="mx-auto max-w-3xl px-5 py-6 text-foreground">
      <Link href="/" className="text-[12px] text-muted">
        ← Inicio
      </Link>
      <h1 className="mt-2 text-[26px] font-semibold tracking-tight">Transferencias</h1>
      <p className="mt-1 text-[14px] text-muted">Mueve unidades entre ubicaciones. Queda en Neon al instante.</p>

      <form onSubmit={onSubmit} className="glass-card mt-8 space-y-4 rounded-2xl p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Origen</span>
            <input
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={origen}
              onChange={(e) => setOrigen(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Destino</span>
            <input
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5 sm:col-span-1">
            <span className="text-[12px] text-muted">SKU</span>
            <input
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Opcional"
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-1">
            <span className="text-[12px] text-muted">Código / serie</span>
            <input
              className="glass-field h-11 w-full rounded-xl px-3 font-mono text-[15px] outline-none"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Opcional"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Cantidad</span>
            <input
              type="number"
              min={1}
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-[12px] text-muted">Nota</span>
          <input
            className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Motivo o referencia"
          />
        </label>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={blocked}
            className="glass-button glass-button-primary h-11 rounded-xl px-5 text-[14px] font-medium disabled:opacity-50"
          >
            Registrar transferencia
          </button>
          {msg ? <span className="text-[13px] text-muted">{msg}</span> : null}
        </div>
      </form>

      <section className="mt-10">
        <h2 className="text-[15px] font-medium text-muted">Historial</h2>
        <div className="mt-3 space-y-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-muted">Aún no hay transferencias.</p>
          ) : (
            rows.map((r) => (
              <div key={r.id} className="glass-card rounded-2xl px-4 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[15px] font-medium">
                    {r.origen} → {r.destino}
                  </p>
                  <p className="text-[12px] text-muted">
                    {new Date(r.createdAt).toLocaleString('es-PE')}
                  </p>
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {[r.sku && `SKU ${r.sku}`, r.codigo && `Cód. ${r.codigo}`, `×${r.cantidad}`]
                    .filter(Boolean)
                    .join(' · ')}
                  {r.nota ? ` · ${r.nota}` : ''}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
