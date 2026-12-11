'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { listarEtiquetas, type Etiqueta } from '@/lib/etiquetas';
import { onLive } from '@/lib/live';
import { listarProductos } from '@/lib/pos/productos';
import type { ProductoPos } from '@/lib/pos/tipos';
import { registrarPedido } from '@/lib/pedidos';

type Linea = {
  id: string;
  nombre: string;
  sku: string;
  precio: number;
  qty: number;
  custom?: boolean;
};

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

export function PedidoNuevoScreen() {
  const router = useRouter();
  const [contacto, setContacto] = useState('');
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [productos, setProductos] = useState<ProductoPos[]>([]);
  const [etiquetasCat, setEtiquetasCat] = useState<Etiqueta[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [descuento, setDescuento] = useState('0');
  const [envio, setEnvio] = useState('0');
  const [impuesto, setImpuesto] = useState('0');
  const [notas, setNotas] = useState('');
  const [mercado, setMercado] = useState('Perú');
  const [customNombre, setCustomNombre] = useState('');
  const [customPrecio, setCustomPrecio] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [showCatalogo, setShowCatalogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const load = async () => {
      setProductos(await listarProductos());
      setEtiquetasCat(await listarEtiquetas('frecuentes'));
    };
    void load();
    return onLive(() => void load());
  }, []);

  const subtotal = useMemo(
    () => lineas.reduce((s, l) => s + Number(l.precio) * Number(l.qty), 0),
    [lineas]
  );
  const desc = Number(descuento || 0);
  const env = Number(envio || 0);
  const imp = Number(impuesto || 0);
  const total = Math.max(0, subtotal - desc + env + imp);

  function addProducto(p: ProductoPos) {
    setLineas((prev) => {
      const i = prev.findIndex((l) => l.sku === p.sku && !l.custom);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `ln-${Date.now()}-${p.sku}`,
          nombre: p.nombre || p.sku,
          sku: p.sku,
          precio: Number(p.precio || 0),
          qty: 1,
        },
      ];
    });
    setShowCatalogo(false);
  }

  function addCustom() {
    const nombre = customNombre.trim();
    const precio = Number(customPrecio || 0);
    if (!nombre) return;
    setLineas((prev) => [
      ...prev,
      {
        id: `ln-c-${Date.now()}`,
        nombre,
        sku: '',
        precio,
        qty: 1,
        custom: true,
      },
    ]);
    setCustomNombre('');
    setCustomPrecio('');
    setShowCustom(false);
  }

  function toggleTag(nombre: string) {
    setTags((prev) =>
      prev.includes(nombre) ? prev.filter((t) => t !== nombre) : [...prev, nombre]
    );
  }

  function addTagDraft() {
    const n = tagDraft.trim();
    if (!n) return;
    setTags((prev) => (prev.includes(n) ? prev : [...prev, n]));
    setTagDraft('');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!lineas.length) {
      setErr('Agrega al menos un producto o artículo.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const producto = lineas.map((l) => `${l.qty}× ${l.nombre}`).join(', ');
      const sku = lineas
        .map((l) => l.sku)
        .filter(Boolean)
        .join(',');
      await registrarPedido({
        producto,
        sku,
        precio: total,
        contacto,
        descuento: desc,
        envio: env,
        impuesto: imp,
        notas,
        etiquetas: tags,
        mercado,
      });
      router.push('/pedidos');
    } catch {
      setErr('No se pudo crear el pedido');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-xl space-y-4 pb-8 text-[#1A1A1A]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">Crear pedido</h1>
          <p className="mt-1 text-[13px] text-[#616161]">Contacto, productos, pago y etiquetas.</p>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="h-9 shrink-0 rounded-[10px] bg-[#1A1A1A] px-3 text-[13px] font-semibold text-white disabled:opacity-40"
        >
          {busy ? 'Guardando…' : 'Guardar'}
        </button>
      </header>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Detalles de contacto</p>
        </div>
        <div className="px-4 py-3">
          <label className="block space-y-1">
            <span className="text-[12px] text-[#616161]">Cliente / WhatsApp</span>
            <input
              value={contacto}
              onChange={(e) => setContacto(e.target.value)}
              placeholder="Nombre o número"
              className="h-10 w-full rounded-[10px] border border-[#E3E3E3] px-3 text-[13px] outline-none focus:border-[#1A1A1A]"
            />
          </label>
        </div>
      </section>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="flex items-center justify-between border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Productos</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowCatalogo((v) => !v)}
              className="text-[12px] font-medium text-[#1A1A1A]"
            >
              Agregar producto
            </button>
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              className="text-[12px] font-medium text-[#616161]"
            >
              Artículo personalizado
            </button>
          </div>
        </div>

        {showCatalogo ? (
          <div className="max-h-48 overflow-y-auto border-b border-[#E3E3E3]">
            {productos.slice(0, 40).map((p) => (
              <button
                key={p.sku}
                type="button"
                onClick={() => addProducto(p)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F1F2F4]"
              >
                <span className="min-w-0 truncate text-[13px] font-medium">{p.nombre || p.sku}</span>
                <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#616161]">
                  {soles(Number(p.precio || 0))}
                </span>
              </button>
            ))}
            {!productos.length ? (
              <p className="px-4 py-4 text-[13px] text-[#616161]">Sin productos en catálogo.</p>
            ) : null}
          </div>
        ) : null}

        {showCustom ? (
          <div className="flex flex-col gap-2 border-b border-[#E3E3E3] px-4 py-3 sm:flex-row">
            <input
              value={customNombre}
              onChange={(e) => setCustomNombre(e.target.value)}
              placeholder="Nombre del artículo"
              className="h-9 min-w-0 flex-1 rounded-[10px] border border-[#E3E3E3] px-3 text-[13px] outline-none"
            />
            <input
              value={customPrecio}
              onChange={(e) => setCustomPrecio(e.target.value)}
              placeholder="Precio"
              inputMode="decimal"
              className="h-9 w-28 rounded-[10px] border border-[#E3E3E3] px-3 font-mono text-[13px] tabular-nums outline-none"
            />
            <button
              type="button"
              onClick={addCustom}
              className="h-9 rounded-[10px] bg-[#F1F2F4] px-3 text-[13px] font-medium"
            >
              Añadir
            </button>
          </div>
        ) : null}

        {lineas.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-[#616161]">
            Agrega producto o un artículo personalizado.
          </p>
        ) : (
          <ul>
            {lineas.map((l) => (
              <li
                key={l.id}
                className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] px-4 py-3 first:border-t-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{l.nombre}</p>
                  <p className="text-[12px] tabular-nums text-[#616161]">
                    {l.qty} × {soles(l.precio)}
                    {l.sku ? ` · ${l.sku}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] tabular-nums">{soles(l.precio * l.qty)}</span>
                  <button
                    type="button"
                    aria-label="Quitar"
                    onClick={() => setLineas((prev) => prev.filter((x) => x.id !== l.id))}
                    className="text-[#616161]"
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Pago</p>
        </div>
        <div className="space-y-0 px-4 py-1">
          <div className="flex items-center justify-between py-2.5 text-[13px]">
            <span className="text-[#616161]">Subtotal</span>
            <span className="font-mono tabular-nums">{soles(subtotal)}</span>
          </div>
          <label className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] py-2.5 text-[13px]">
            <span className="text-[#616161]">Descuento</span>
            <input
              value={descuento}
              onChange={(e) => setDescuento(e.target.value)}
              inputMode="decimal"
              className="h-8 w-28 rounded-[8px] border border-[#E3E3E3] px-2 text-right font-mono tabular-nums outline-none"
            />
          </label>
          <label className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] py-2.5 text-[13px]">
            <span className="text-[#616161]">Envío</span>
            <input
              value={envio}
              onChange={(e) => setEnvio(e.target.value)}
              inputMode="decimal"
              className="h-8 w-28 rounded-[8px] border border-[#E3E3E3] px-2 text-right font-mono tabular-nums outline-none"
            />
          </label>
          <label className="flex items-center justify-between gap-3 border-t border-[#E3E3E3] py-2.5 text-[13px]">
            <span className="text-[#616161]">Impuesto</span>
            <input
              value={impuesto}
              onChange={(e) => setImpuesto(e.target.value)}
              inputMode="decimal"
              className="h-8 w-28 rounded-[8px] border border-[#E3E3E3] px-2 text-right font-mono tabular-nums outline-none"
            />
          </label>
          <div className="flex items-center justify-between border-t border-[#E3E3E3] py-3 text-[14px] font-semibold">
            <span>Total</span>
            <span className="font-mono tabular-nums">{soles(total)}</span>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Notas</p>
        </div>
        <div className="px-4 py-3">
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
            placeholder="Notas internas del pedido"
            className="w-full resize-none rounded-[10px] border border-[#E3E3E3] px-3 py-2 text-[13px] outline-none focus:border-[#1A1A1A]"
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Etiquetas</p>
        </div>
        <div className="space-y-3 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {etiquetasCat.slice(0, 12).map((t) => {
              const on = tags.includes(t.nombre);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTag(t.nombre)}
                  className={`h-8 rounded-full px-3 text-[12px] font-medium ${
                    on ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4] text-[#1A1A1A]'
                  }`}
                >
                  {t.nombre}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTagDraft();
                }
              }}
              placeholder="Nueva etiqueta…"
              className="h-9 min-w-0 flex-1 rounded-[10px] border border-[#E3E3E3] px-3 text-[13px] outline-none"
            />
            <button
              type="button"
              onClick={addTagDraft}
              className="h-9 rounded-[10px] bg-[#F1F2F4] px-3 text-[13px] font-medium"
            >
              Añadir
            </button>
          </div>
          {tags.length ? (
            <p className="text-[12px] text-[#616161]">Seleccionadas: {tags.join(', ')}</p>
          ) : null}
        </div>
      </section>

      <section className="overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-white">
        <div className="border-b border-[#E3E3E3] px-4 py-3">
          <p className="text-[14px] font-semibold">Mercados</p>
        </div>
        <div className="px-4 py-3">
          <select
            value={mercado}
            onChange={(e) => setMercado(e.target.value)}
            className="h-10 w-full rounded-[10px] border border-[#E3E3E3] bg-white px-3 text-[13px] outline-none"
          >
            <option value="Perú">Perú</option>
            <option value="Tienda física">Tienda física</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Online">Online</option>
          </select>
        </div>
      </section>

      {err ? <p className="text-[13px] text-[#d92d20]">{err}</p> : null}
    </form>
  );
}
