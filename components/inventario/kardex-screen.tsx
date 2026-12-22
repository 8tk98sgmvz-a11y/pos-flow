'use client';

import { useEffect, useState } from 'react';

type Movimiento = {
  id: string;
  createdAt: string;
  tipo: string;
  sku: string;
  codigo: string;
  cantidad: number;
  origen: string;
  destino: string;
  nota: string;
  nombre: string;
};

export function KardexScreen() {
  const [q, setQ] = useState('');
  const [lugar, setLugar] = useState<'Todos' | 'Tienda' | 'Almacén'>('Todos');
  const [rows, setRows] = useState<Movimiento[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = q.trim() ? `?sku=${encodeURIComponent(q.trim())}` : '';
      void fetch(`/api/kardex${params}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => setRows(Array.isArray(data) ? data : []))
        .catch(() => setRows([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const visibles = rows.filter((row) => {
    if (lugar === 'Todos') return true;
    return mismoLugar(row.origen, lugar) || mismoLugar(row.destino, lugar);
  });

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <p className="text-[13px] text-[#616161]">Entradas, ventas, traslados, conteos y devoluciones.</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Producto, SKU o serie"
        className="h-12 w-full rounded-xl border border-[#E3E3E3] bg-white px-3 text-[15px]"
      />
      <div className="grid grid-cols-3 gap-1.5">
        {(['Todos', 'Tienda', 'Almacén'] as const).map((op) => (
          <button
            key={op}
            type="button"
            onClick={() => setLugar(op)}
            className={`h-11 rounded-xl text-[13px] font-medium ${lugar === op ? 'bg-[#1A1A1A] text-white' : 'bg-white'}`}
          >
            {op}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
        {visibles.length === 0 ? <p className="px-4 py-6 text-[13px] text-[#616161]">Sin movimientos</p> : null}
        {visibles.map((row) => (
          <article key={row.id} className="border-t border-[#F1F2F4] px-4 py-3 first:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium">{row.nombre || row.sku || 'Movimiento'}</p>
                <p className="text-[12px] text-[#616161]">
                  {cuando(row.createdAt)} · {etiqueta(row.tipo)}
                </p>
              </div>
              <p className="shrink-0 text-[14px] font-semibold tabular-nums">{Number(row.cantidad || 0)}</p>
            </div>
            <p className="mt-1 text-[12px] text-[#616161]">
              {row.origen || '—'} → {row.destino || '—'}
              {row.nota ? ` · ${row.nota}` : ''}
              {row.codigo ? ` · ${row.codigo}` : ''}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function mismoLugar(valor: string, lugar: 'Tienda' | 'Almacén') {
  const texto = String(valor || '').toLowerCase();
  if (lugar === 'Almacén') return texto.includes('almac');
  return texto.includes('tienda');
}

function cuando(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function etiqueta(tipo: string) {
  const t = String(tipo || '').toUpperCase();
  if (t === 'VENTA') return 'Venta';
  if (t === 'INGRESO') return 'Ingreso';
  if (t === 'CONTEO') return 'Conteo';
  if (t === 'TRANSFERENCIA' || t === 'TRASLADO') return 'Traslado';
  if (t === 'DEVOLUCION') return 'Devolución';
  if (t === 'MERMA') return 'Merma';
  if (t === 'ANULACION') return 'Anulación';
  if (t === 'CAMBIO') return 'Cambio';
  return 'Ajuste';
}
