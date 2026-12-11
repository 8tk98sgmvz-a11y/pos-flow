'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { onLive } from '@/lib/live';
import {
  crearDescuento,
  listarDescuentos,
  toggleDescuento,
  type Descuento,
} from '@/lib/descuentos';

function etiqueta(d: Descuento) {
  return d.tipo === 'FIJO' ? `S/ ${Number(d.valor).toFixed(2)}` : `${Number(d.valor)}%`;
}

export default function DescuentosPage() {
  const [rows, setRows] = useState<Descuento[]>([]);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<'PCT' | 'FIJO'>('PCT');
  const [valor, setValor] = useState('');
  const [nota, setNota] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => setRows(await listarDescuentos());

  useEffect(() => {
    void load();
    return onLive(() => void load());
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await crearDescuento({
        nombre,
        tipo,
        valor: Number(valor) || 0,
        nota,
      });
      setNombre('');
      setValor('');
      setNota('');
      setMsg('Descuento creado');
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
      <h1 className="mt-2 text-[26px] font-semibold tracking-tight">Descuentos</h1>
      <p className="mt-1 text-[14px] text-muted">Define ofertas por porcentaje o monto fijo.</p>

      <form onSubmit={onSubmit} className="glass-card mt-8 space-y-4 rounded-2xl p-5">
        <label className="block space-y-1.5">
          <span className="text-[12px] text-muted">Nombre</span>
          <input
            className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Remate fin de semana"
            required
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Tipo</span>
            <select
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={tipo}
              onChange={(e) => setTipo(e.target.value === 'FIJO' ? 'FIJO' : 'PCT')}
            >
              <option value="PCT">Porcentaje (%)</option>
              <option value="FIJO">Monto fijo (S/)</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-[12px] text-muted">Valor</span>
            <input
              type="number"
              min={0}
              step="0.01"
              className="glass-field h-11 w-full rounded-xl px-3 text-[15px] outline-none"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder={tipo === 'PCT' ? '15' : '20.00'}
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
            placeholder="Opcional"
          />
        </label>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy}
            className="glass-button glass-button-primary h-11 rounded-xl px-5 text-[14px] font-medium disabled:opacity-50"
          >
            Crear descuento
          </button>
          {msg ? <span className="text-[13px] text-muted">{msg}</span> : null}
        </div>
      </form>

      <section className="mt-10">
        <h2 className="text-[15px] font-medium text-muted">Activos e inactivos</h2>
        <div className="mt-3 space-y-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-muted">Sin descuentos todavía.</p>
          ) : (
            rows.map((d) => {
              const on = Number(d.activo) === 1 || d.activo === true;
              return (
                <div
                  key={d.id}
                  className="glass-card flex items-center justify-between gap-4 rounded-2xl px-4 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium">{d.nombre}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {etiqueta(d)}
                      {d.nota ? ` · ${d.nota}` : ''}
                      {!on ? ' · pausado' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="glass-button h-10 shrink-0 rounded-xl px-3 text-[13px]"
                    onClick={() => void toggleDescuento(d.id, !on).then(load)}
                  >
                    {on ? 'Pausar' : 'Activar'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
