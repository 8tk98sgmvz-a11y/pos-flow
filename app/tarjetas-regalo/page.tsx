'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import { useTarjetasOps } from '@/hooks/useTarjetasOps';
import type { TarjetaRegalo } from '@/lib/tarjetas-regalo';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function codigoNuevo() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GF-${part}`;
}

export default function TarjetasRegaloPage() {
  const { emitir, canjear, listar } = useTarjetasOps();
  const [rows, setRows] = useState<TarjetaRegalo[]>([]);
  const [codigo, setCodigo] = useState(codigoNuevo);
  const [saldo, setSaldo] = useState('');
  const [nota, setNota] = useState('');
  const [canjeCodigo, setCanjeCodigo] = useState('');
  const [canjeMonto, setCanjeMonto] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => setRows(await listar());

  useEffect(() => {
    void load();
    return onLive(() => void load());
  }, []);

  async function onEmitir(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await emitir({ codigo, saldo: Number(saldo) || 0, nota });
      setCodigo(codigoNuevo());
      setSaldo('');
      setNota('');
      setMsg('Tarjeta emitida');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function onCanjear(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await canjear({ codigo: canjeCodigo, monto: Number(canjeMonto) || 0 });
      setCanjeCodigo('');
      setCanjeMonto('');
      setMsg('Canje aplicado');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-6 text-[#1A1A1A]">
      <Link href="/" className="text-[12px] text-[#616161]">
        ← Inicio
      </Link>
      <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Tarjetas de regalo</h1>
      <p className="mt-1 text-[13px] text-[#616161]">Emite y canjea con validación de saldo en Neon.</p>

      <form onSubmit={onEmitir} className="mt-6 space-y-4 rounded-2xl border border-[#E3E3E3] bg-white p-5">
        <p className="text-[14px] font-semibold">Emitir</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[12px] text-[#616161]">Código</span>
            <div className="flex gap-2">
              <input
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#E3E3E3] px-3 font-mono text-[14px] outline-none"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                required
              />
              <button
                type="button"
                className="h-11 shrink-0 rounded-xl bg-[#F1F2F4] px-3 text-[13px] font-medium"
                onClick={() => setCodigo(codigoNuevo())}
              >
                Nuevo
              </button>
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-[#616161]">Saldo inicial</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px] tabular-nums outline-none"
              value={saldo}
              onChange={(e) => setSaldo(e.target.value)}
              placeholder="100.00"
              required
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-[12px] text-[#616161]">Nota</span>
          <input
            className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px] outline-none"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Cliente o ocasión"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="h-11 rounded-xl bg-[#1A1A1A] px-5 text-[14px] font-semibold text-white disabled:opacity-50"
        >
          Emitir tarjeta
        </button>
      </form>

      <form onSubmit={onCanjear} className="mt-4 space-y-4 rounded-2xl border border-[#E3E3E3] bg-white p-5">
        <p className="text-[14px] font-semibold">Canjear</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[12px] text-[#616161]">Código</span>
            <input
              className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 font-mono text-[14px] outline-none"
              value={canjeCodigo}
              onChange={(e) => setCanjeCodigo(e.target.value.toUpperCase())}
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-[#616161]">Monto</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px] tabular-nums outline-none"
              value={canjeMonto}
              onChange={(e) => setCanjeMonto(e.target.value)}
              required
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="h-11 rounded-xl bg-[#F1F2F4] px-5 text-[14px] font-semibold text-[#1A1A1A] disabled:opacity-50"
        >
          Canjear saldo
        </button>
      </form>

      {msg ? <p className="mt-3 text-[13px] text-[#616161]">{msg}</p> : null}

      <section className="mt-8">
        <h2 className="text-[13px] font-medium text-[#616161]">Emitidas</h2>
        <div className="mt-3 space-y-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-[#616161]">Ninguna tarjeta aún.</p>
          ) : (
            rows.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E3E3E3] bg-white px-4 py-4"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[15px] font-medium tracking-wide">{t.codigo}</p>
                  <p className="mt-0.5 text-[13px] text-[#616161]">
                    {t.estado}
                    {t.nota ? ` · ${t.nota}` : ''}
                    {' · '}
                    {new Date(t.createdAt).toLocaleDateString('es-PE')}
                  </p>
                </div>
                <p className="shrink-0 text-[16px] font-semibold tabular-nums">{soles(t.saldo)}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
