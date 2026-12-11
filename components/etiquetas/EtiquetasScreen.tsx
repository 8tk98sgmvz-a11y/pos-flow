'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { onLive } from '@/lib/live';
import {
  crearEtiqueta,
  listarEtiquetas,
  type Etiqueta,
  type OrdenEtiquetas,
} from '@/lib/etiquetas';

export function EtiquetasScreen() {
  const [rows, setRows] = useState<Etiqueta[]>([]);
  const [q, setQ] = useState('');
  const [nombre, setNombre] = useState('');
  const [orden, setOrden] = useState<OrdenEtiquetas>('frecuentes');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => setRows(await listarEtiquetas(orden));

  useEffect(() => {
    void load();
    const stop = onLive(() => void load());
    return () => stop();
  }, [orden]);

  const filtradas = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => r.nombre.toLowerCase().includes(s));
  }, [rows, q]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const n = nombre.trim();
    if (!n) return;
    setBusy(true);
    setMsg('');
    try {
      const row = await crearEtiqueta(n);
      if (!row) {
        setMsg('No se pudo crear');
        return;
      }
      setNombre('');
      setMsg('Etiqueta creada');
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 text-[#1A1A1A]">
      <header>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em]">Etiquetas</h1>
        <p className="mt-1 text-[13px] text-[#616161]">
          Organiza pedidos y productos. Se sincronizan al instante.
        </p>
      </header>

      <form onSubmit={onCreate} className="flex gap-2">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Crear etiqueta…"
          className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#E3E3E3] bg-white px-3 text-[13px] outline-none focus:border-[#1A1A1A]"
        />
        <button
          type="submit"
          disabled={busy || !nombre.trim()}
          className="h-10 shrink-0 rounded-[10px] bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
        >
          Crear
        </button>
      </form>
      {msg ? <p className="text-[12px] text-[#008060]">{msg}</p> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar etiquetas…"
          className="h-10 w-full max-w-md rounded-[10px] border border-[#E3E3E3] bg-white px-3 text-[13px] outline-none focus:border-[#1A1A1A]"
        />
        <div className="flex gap-1.5">
          {(
            [
              { id: 'frecuentes', label: 'Usadas frecuentemente' },
              { id: 'alfa', label: 'Alfabético' },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setOrden(o.id)}
              className={`h-8 rounded-full px-3 text-[12px] font-medium ${
                orden === o.id ? 'bg-[#F1F2F4] text-[#1A1A1A]' : 'text-[#616161] hover:bg-[#F1F2F4]'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        {filtradas.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-[#616161]">
            {q.trim() ? 'Sin coincidencias.' : 'Aún no hay etiquetas. Crea la primera arriba.'}
          </p>
        ) : (
          <ul>
            {filtradas.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] px-4 py-3.5 first:border-t-0"
              >
                <span className="text-[14px] font-medium">{r.nombre}</span>
                <span className="text-[12px] tabular-nums text-[#616161]">
                  {Number(r.usos || 0)} usos
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
