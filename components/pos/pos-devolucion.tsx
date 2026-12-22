'use client';

import { useEffect, useMemo, useState } from 'react';
import { leerTicket, registrarDevolucion, type TicketDetalle } from '@/lib/pos/devolucion';
import type { ProductoPos, VentaHoy } from '@/lib/pos/tipos';
import { etiqueta } from '@/lib/pos/partes';

const CANALES = ['EFECTIVO', 'YAPE', 'PLIN', 'TARJETA', 'TRANSFERENCIA', 'CCI'] as const;

export function PosDevolucion({
  ventas,
  catalogo,
  ticketInicial,
  onCerrar,
  onListo,
}: {
  ventas: VentaHoy[];
  catalogo: ProductoPos[];
  ticketInicial?: string;
  onCerrar: () => void;
  onListo: (mensaje: string) => void;
}) {
  const [busqueda, setBusqueda] = useState(ticketInicial || '');
  const [ticket, setTicket] = useState<TicketDetalle | null>(null);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [destino, setDestino] = useState<Record<string, 'stock' | 'merma'>>({});
  const [canal, setCanal] = useState('EFECTIVO');
  const [cambioQ, setCambioQ] = useState('');
  const [cambios, setCambios] = useState<{ id: string; nombre: string; precio: number; quantity: number }[]>([]);
  const [aviso, setAviso] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ticketInicial) return;
    void abrir(ticketInicial);
  }, [ticketInicial]);

  async function abrir(id: string) {
    const limpio = id.trim();
    if (!limpio) return;
    setAviso('');
    const data = await leerTicket(limpio);
    if (!data) {
      setAviso('No encontré ese ticket');
      setTicket(null);
      return;
    }
    setTicket(data);
    setCanal(data.canal === 'MIXTO' || data.canal === 'FIADO' ? 'EFECTIVO' : data.canal);
    setQty({});
    setDestino({});
  }

  const lineas = useMemo(() => {
    if (!ticket) return [];
    const mapa = new Map<string, TicketDetalle['items'][number]>();
    for (const item of ticket.items) {
      const prev = mapa.get(item.productoId);
      if (!prev) mapa.set(item.productoId, { ...item });
      else prev.quantity += item.quantity;
    }
    return [...mapa.values()].map((item) => ({ ...item, queda: Math.max(0, item.quantity - item.devuelto) }));
  }, [ticket]);

  const devuelto = lineas.reduce((acc, item) => acc + item.precio * numero(qty[item.productoId]), 0);
  const entra = cambios.reduce((acc, item) => acc + item.precio * item.quantity, 0);
  const neto = entra - devuelto;
  const sugeridos = catalogo
    .filter((p) => cambioQ.trim() && `${p.nombre} ${p.sku}`.toLowerCase().includes(cambioQ.trim().toLowerCase()))
    .slice(0, 5);

  async function confirmar() {
    if (!ticket || busy) return;
    const pedidas = lineas
      .map((item) => ({
        productoId: item.productoId,
        quantity: numero(qty[item.productoId]),
        destino: destino[item.productoId] || 'stock',
      }))
      .filter((l) => l.quantity > 0);
    if (!pedidas.length) {
      setAviso('Indica cuánto regresa');
      return;
    }
    setBusy(true);
    setAviso('');
    try {
      const res = await registrarDevolucion({
        ventaId: ticket.id,
        canal: ticket.canal === 'FIADO' ? 'FIADO' : canal,
        lineas: pedidas.map((l) => ({ ...l, destino: l.destino === 'merma' ? 'merma' : 'stock' })),
        cambios: cambios.map((c) => ({ productoId: c.id, quantity: c.quantity })),
      });
      onListo(res.mensaje);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo registrar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-[16px] font-semibold">Devolución o cambio</p>
          <button type="button" className="h-11 px-2 text-[13px] font-medium" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void abrir(busqueda);
            }}
          >
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Ticket"
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#E3E3E3] px-3 text-[14px]"
            />
            <button type="submit" className="h-11 rounded-xl bg-[#1A1A1A] px-3 text-[13px] font-semibold text-white">
              Buscar
            </button>
          </form>
          {!ticket ? (
            <div className="space-y-1">
              {ventas.slice(0, 8).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => void abrir(v.id)}
                  className="flex h-12 w-full items-center justify-between gap-2 text-left"
                >
                  <span className="min-w-0 truncate text-[13px]">{v.descripcion || v.id}</span>
                  <span className="shrink-0 tabular-nums text-[13px]">S/ {Number(v.montoTotal || 0).toFixed(2)}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              <p className="text-[12px] text-[#616161]">
                {ticket.ubicacion} · {etiqueta(ticket.canal)} · S/{' '}
                <span className="tabular-nums">{ticket.montoTotal.toFixed(2)}</span>
              </p>
              {lineas.map((item) => (
                <div key={item.productoId} className="rounded-2xl border border-[#E3E3E3] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-medium">{item.nombre}</p>
                    <p className="shrink-0 text-[12px] text-[#616161]">Quedan {item.queda}</p>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      inputMode="decimal"
                      value={qty[item.productoId] || ''}
                      onChange={(e) => setQty((prev) => ({ ...prev, [item.productoId]: e.target.value }))}
                      placeholder="Cantidad"
                      className="h-11 w-24 rounded-xl border border-[#E3E3E3] px-2 text-right tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setDestino((prev) => ({ ...prev, [item.productoId]: 'stock' }))}
                      className={`h-11 flex-1 rounded-xl text-[12px] font-medium ${(destino[item.productoId] || 'stock') === 'stock' ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
                    >
                      A stock
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestino((prev) => ({ ...prev, [item.productoId]: 'merma' }))}
                      className={`h-11 flex-1 rounded-xl text-[12px] font-medium ${destino[item.productoId] === 'merma' ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
                    >
                      Merma
                    </button>
                  </div>
                </div>
              ))}
              <div>
                <p className="mb-1 text-[12px] font-medium text-[#616161]">Cambio, si aplica</p>
                <input
                  value={cambioQ}
                  onChange={(e) => setCambioQ(e.target.value)}
                  placeholder="Producto que entra"
                  className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[14px]"
                />
                {sugeridos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="flex h-11 w-full items-center justify-between text-left text-[13px]"
                    onClick={() => {
                      setCambios((prev) => {
                        const found = prev.find((c) => c.id === p.id);
                        if (found) return prev.map((c) => (c.id === p.id ? { ...c, quantity: c.quantity + 1 } : c));
                        return [...prev, { id: p.id, nombre: p.nombre, precio: p.precio, quantity: 1 }];
                      });
                      setCambioQ('');
                    }}
                  >
                    <span className="truncate">{p.nombre}</span>
                    <span className="tabular-nums">S/ {p.precio.toFixed(2)}</span>
                  </button>
                ))}
                {cambios.map((c) => (
                  <p key={c.id} className="mt-1 text-[13px]">
                    {c.nombre} x{c.quantity}
                  </p>
                ))}
              </div>
              {ticket.canal !== 'FIADO' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {CANALES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCanal(c)}
                      className={`h-11 rounded-xl text-[11px] font-medium ${canal === c ? 'bg-[#1A1A1A] text-white' : 'bg-[#F1F2F4]'}`}
                    >
                      {etiqueta(c)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[#616161]">El fiado se ajusta en cuentas por cobrar. No entra a caja.</p>
              )}
              <p className="text-[14px] font-medium tabular-nums">
                {neto < -0.009
                  ? `A devolver S/ ${Math.abs(neto).toFixed(2)}`
                  : neto > 0.009
                    ? `A cobrar S/ ${neto.toFixed(2)}`
                    : 'Cambio parejo'}
              </p>
              <p className="text-[12px] leading-4 text-[#616161]">{leyenda(ticket.canal === 'FIADO' ? 'FIADO' : canal, neto)}</p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmar()}
                className="h-14 w-full rounded-xl bg-[#1A1A1A] text-[16px] font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Guardando…' : 'Confirmar'}
              </button>
            </>
          )}
          {aviso ? <p className="text-[13px] text-[#8A6A00]">{aviso}</p> : null}
        </div>
      </div>
    </div>
  );
}

function numero(valor?: string) {
  const n = Number(String(valor || '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function leyenda(canal: string, neto: number) {
  if (Math.abs(neto) <= 0.009) return 'Solo se mueve el inventario.';
  if (canal === 'FIADO') return neto < 0 ? 'Baja lo que el cliente debe.' : 'Sube lo que el cliente debe.';
  if (canal === 'TARJETA') return neto < 0 ? 'Baja lo pendiente de liquidar. No sale de caja.' : 'La diferencia queda por liquidar.';
  if (canal === 'EFECTIVO') return neto < 0 ? 'El reembolso sale de caja.' : 'La diferencia entra a caja.';
  return neto < 0 ? 'El reembolso sale de caja.' : 'La diferencia entra a caja.';
}
