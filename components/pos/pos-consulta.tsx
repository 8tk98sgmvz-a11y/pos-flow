'use client';

import { useMemo, useState } from 'react';
import type { ProductoPos } from '@/lib/pos/tipos';

export function PosConsulta({
  catalogo,
  onCerrar,
}: {
  catalogo: ProductoPos[];
  onCerrar: () => void;
}) {
  const [q, setQ] = useState('');
  const [elegido, setElegido] = useState<ProductoPos | null>(null);
  const hits = useMemo(() => buscar(catalogo, q), [catalogo, q]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-[16px] font-semibold">Consulta de precio</p>
            <p className="text-[12px] text-[#616161]">No se agrega a la venta ni mueve stock</p>
          </div>
          <button type="button" className="h-11 px-2 text-[13px] font-medium" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
        <div className="px-4 pb-3">
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setElegido(null);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              setElegido(hits[0] || null);
            }}
            placeholder="Escanea o escribe nombre, SKU o código"
            className="h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[15px]"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {elegido ? <Ficha producto={elegido} onVolver={() => setElegido(null)} /> : null}
          {!elegido
            ? hits.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setElegido(p)}
                  className="flex h-14 w-full items-center justify-between gap-3 border-b border-[#F1F2F4] text-left"
                >
                  <span className="min-w-0 truncate text-[14px] font-medium">{p.nombre}</span>
                  <span className="shrink-0 tabular-nums text-[14px]">S/ {Number(p.precio || 0).toFixed(2)}</span>
                </button>
              ))
            : null}
          {q.trim() && !hits.length ? <p className="py-6 text-center text-[13px] text-[#616161]">Sin coincidencias</p> : null}
        </div>
      </div>
    </div>
  );
}

function Ficha({ producto, onVolver }: { producto: ProductoPos; onVolver: () => void }) {
  const tienda = Number(producto.stockTienda ?? producto.stock ?? 0);
  const almacen = Number(producto.stockAlmacen || 0);
  return (
    <div className="rounded-2xl border border-[#E3E3E3] bg-[#F6F6F7] p-4">
      <p className="text-[18px] font-semibold leading-6">{producto.nombre}</p>
      <p className="mt-2 text-[28px] font-semibold tabular-nums tracking-[-0.03em]">S/ {Number(producto.precio || 0).toFixed(2)}</p>
      <p className="mt-2 text-[13px] text-[#616161]">SKU {producto.sku || '—'} · Código {producto.barcode || '—'}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stock lugar="Tienda" qty={tienda} />
        <Stock lugar="Almacén" qty={almacen} />
      </div>
      <button type="button" className="mt-3 h-11 text-[13px] font-medium text-[#616161]" onClick={onVolver}>
        Otra consulta
      </button>
    </div>
  );
}

function Stock({ lugar, qty }: { lugar: string; qty: number }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2">
      <p className="text-[11px] text-[#616161]">{lugar}</p>
      <p className="text-[18px] font-semibold tabular-nums">{qty}</p>
    </div>
  );
}

function buscar(catalogo: ProductoPos[], raw: string) {
  const q = raw.trim().toLowerCase();
  if (!q) return catalogo.slice(0, 8);
  const exacto = catalogo.filter(
    (p) => String(p.barcode || '').toLowerCase() === q || String(p.sku || '').toLowerCase() === q
  );
  if (exacto.length) return exacto;
  return catalogo
    .filter((p) => `${p.nombre} ${p.sku} ${p.barcode || ''}`.toLowerCase().includes(q))
    .slice(0, 8);
}
