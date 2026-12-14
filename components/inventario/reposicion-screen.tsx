'use client';

import { useEffect, useState } from 'react';
import { crearTransferencia } from '@/lib/transferencias';
import { cargarProductos, guardarProducto } from '@/lib/pos/productos';
import type { ProductoPos } from '@/lib/pos/tipos';

export function ReposicionScreen() {
  const [rows, setRows] = useState<ProductoPos[]>([]);
  const [aviso, setAviso] = useState('');

  async function cargar() {
    setRows(await cargarProductos());
  }

  useEffect(() => {
    void cargar();
  }, []);

  const alertas = rows.filter((p) => Number(p.stockMinimo || 0) > 0 && Number(p.stockTienda ?? p.stock ?? 0) < Number(p.stockMinimo));

  async function fijarMinimo(p: ProductoPos, valor: string) {
    const stockMinimo = Number(valor);
    if (!Number.isFinite(stockMinimo) || stockMinimo < 0) return;
    const next = { ...p, stockMinimo };
    setRows((prev) => prev.map((row) => (row.id === p.id ? next : row)));
    try {
      await guardarProducto(next);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo guardar el mínimo');
    }
  }

  async function traer(p: ProductoPos) {
    const tienda = Number(p.stockTienda ?? p.stock ?? 0);
    const falta = Math.max(0, Number(p.stockMinimo || 0) - tienda);
    const almacen = Number(p.stockAlmacen || 0);
    const mover = Math.min(falta, almacen);
    if (!p.sku) {
      setAviso('El producto necesita SKU para moverlo');
      return;
    }
    if (mover <= 0) {
      setAviso(`${p.nombre} no tiene unidades en Almacén. Toca pedirlo al proveedor.`);
      return;
    }
    try {
      await crearTransferencia({
        origen: 'Almacén',
        destino: 'Tienda',
        sku: p.sku,
        cantidad: mover,
        nota: 'Reposición',
      });
      setAviso(`Pasaron ${mover} de ${p.nombre} a Tienda`);
      await cargar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo reponer');
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <p className="text-[13px] text-[#616161]">
        {alertas.length ? `${alertas.length} bajo el mínimo` : 'Nada bajo el mínimo'}. El mínimo se compara con Tienda.
      </p>
      {aviso ? <p className="text-[13px] text-[#8A6A00]">{aviso}</p> : null}
      <div className="space-y-2">
        {(alertas.length ? alertas : rows).slice(0, 30).map((p) => {
          const tienda = Number(p.stockTienda ?? p.stock ?? 0);
          const almacen = Number(p.stockAlmacen || 0);
          const minimo = Number(p.stockMinimo || 0);
          const falta = minimo > tienda;
          const pedir = falta && almacen <= 0;
          return (
            <article key={p.id} className="rounded-2xl border border-[#E3E3E3] bg-white p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[14px] font-medium">{p.nombre}</p>
                  <p className="text-[12px] text-[#616161]">
                    Tienda <span className="tabular-nums">{tienda}</span> · Almacén <span className="tabular-nums">{almacen}</span>
                  </p>
                </div>
                <input
                  inputMode="decimal"
                  defaultValue={minimo || ''}
                  placeholder="Mín."
                  aria-label={`Mínimo de ${p.nombre}`}
                  onBlur={(e) => void fijarMinimo(p, e.target.value)}
                  className="h-11 w-16 rounded-xl border border-[#E3E3E3] text-center tabular-nums"
                />
              </div>
              {falta ? (
                <button
                  type="button"
                  onClick={() => void traer(p)}
                  className="mt-2 h-11 w-full rounded-xl bg-[#1A1A1A] text-[13px] font-semibold text-white"
                >
                  {pedir ? 'Pedir a proveedor' : 'Traer de Almacén'}
                </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
