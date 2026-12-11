'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import {
  emitirTarjeta,
  listarTarjetas,
  type TarjetaRegalo,
} from '@/lib/tarjetas-regalo';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function codigoNuevo() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GF-${part}`;
}

export default function TarjetasRegaloPage() {
  const [rows, setRows] = useState<TarjetaRegalo[]>([]);
  const [codigo, setCodigo] = useState(codigoNuevo);
  const [saldo, setSaldo] = useState('');
  const [nota, setNota] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => setRows(await listarTarjetas());

  useEffect(() => {
    void load();
    return onLive(() => void load());
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await emitirTarjeta({
        codigo,
        saldo: Number(saldo) || 0,
        nota,
      });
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

  return (
    <div className="mx-auto max-w-3xl px-5 py-6 text-foreground">
      <Link href="/" className="text-[12px] text-muted">
        ← Inicio
      </Link>
      <h1 className="mt-2 text-[26px] font-semibold tracking-tight">Tarjetas de regalo</h1>
      <p className="mt-1 text-[14px] text-muted">Emite códigos con saldo y consúltalos en Neon.</p>

      <form onSubmit={onSubmit} className="glass-card mt-8 space-y-4 rounded-2xl p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Código</span>
            <div className="flex gap-2">
              <input
                className="glass-field h-11 min-w-0 flex-1 rounded-xl px-3 font-mono text-[15px] outline-none"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                required
              />
              <button
                type="button"
                className="glass-button h-11 shrink-0 rounded-xl px-3 text-[13px]"
                onClick={() => setCodigo(codigoNuevo())}
              >
                Nuevo
              </button>
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Saldo inicial</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={saldo}
              onChange={(e) => setSaldo(e.target.value)}
              placeholder="100.00"
              required
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-[12px] text-muted">Nota</span>
          <input
            className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Cliente o ocasión"
          />
        </label>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy}
            className="glass-button glass-button-primary h-11 rounded-xl px-5 text-[14px] font-medium disabled:opacity-50"
          >
            Emitir tarjeta
          </button>
          {msg ? <span className="text-[13px] text-muted">{msg}</span> : null}
        </div>
      </form>

      <section className="mt-10">
        <h2 className="text-[15px] font-medium text-muted">Emitidas</h2>
        <div className="mt-3 space-y-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-muted">Ninguna tarjeta aún.</p>
          ) : (
            rows.map((t) => (
              <div
                key={t.id}
                className="glass-card flex items-center justify-between gap-4 rounded-2xl px-4 py-4"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[15px] font-medium tracking-wide">{t.codigo}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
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
