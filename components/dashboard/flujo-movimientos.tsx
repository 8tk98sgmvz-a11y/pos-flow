'use client';

import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { Badge, Button, Card, Text } from '@/components/ui';
import type { MovimientoCaja } from '@/lib/caja';
import { fechaFlujo } from '@/lib/flujo/fecha';
import { etiquetaNaturaleza, leerNaturaleza, tituloLimpio } from '@/lib/flujo/naturaleza';
import type { VentaFlujo } from '@/lib/flujo/tipos';
import { esDigital, esFiado, money } from '@/lib/money';
import { ETIQUETA_ESTADO, NOMBRES_PASARELA, type PagoVista } from '@/lib/services/pagos';

const TAMANO = 20;

type Ficha = {
  medio: string;
  titulo: string;
  filas: { label: string; value: string }[];
};

type Linea = {
  id: string;
  titulo: string;
  cuando: string;
  medio: string;
  monto: number;
  tono: 'success' | 'warning' | 'danger';
  ficha: Ficha;
};

function medio(canal?: string) {
  const c = String(canal || '').toUpperCase();
  if (c === 'YAPE') return 'Yape';
  if (c === 'PLIN') return 'Plin';
  if (c === 'TARJETA') return 'Tarjeta';
  if (c === 'BANCO') return 'Banco';
  if (c === 'TRANSFERENCIA') return 'Transferencia';
  if (c === 'CCI') return 'CCI';
  if (c === 'BCP') return 'BCP';
  if (c === 'BBVA') return 'BBVA';
  if (c === 'INTERBANK') return 'Interbank';
  if (c === 'FIADO') return 'Fiado por cobrar';
  if (c === 'EFECTIVO') return 'Efectivo';
  return canal || 'Pago';
}

function soles(valor?: number) {
  return `S/ ${money(Number(valor || 0)).toFixed(2)}`;
}

function tituloVenta(v: VentaFlujo) {
  const nombre = v.cliente?.trim();
  if (nombre) return nombre;
  if (esDigital(v.canal)) return 'Sin nombre';
  return v.descripcion || 'Venta';
}

function fichaVenta(v: VentaFlujo): Ficha {
  return {
    medio: medio(v.canal),
    titulo: tituloVenta(v),
    filas: [
      { label: esFiado(v.canal) ? 'Debe' : 'Pagó', value: soles(v.montoTotal) },
      { label: 'Compró', value: v.descripcion || 'Venta' },
      { label: 'Cuándo', value: fechaFlujo(v.createdAt) },
    ],
  };
}

function fichaCaja(m: MovimientoCaja): Ficha {
  const salida = m.tipo === 'gasto';
  const digital = esDigital(m.canal);
  const nat = leerNaturaleza(m.descripcion);
  const titulo = tituloLimpio(m.descripcion, salida ? 'Gasto' : 'Ingreso');
  return {
    medio: digital ? medio(m.canal) : etiquetaNaturaleza(nat, m.tipo),
    titulo,
    filas: [
      { label: salida ? 'Salió' : 'Entró', value: soles(m.monto) },
      { label: 'Tipo', value: etiquetaNaturaleza(nat, m.tipo) },
      { label: 'Bolsillo', value: medio(m.canal) },
      { label: 'Cuándo', value: fechaFlujo(m.createdAt) },
    ],
  };
}

function lineaVenta(v: VentaFlujo, i: number, pago?: PagoVista): Linea {
  const fiado = esFiado(v.canal);
  const ficha = fichaVenta(v);
  if (pago) {
    ficha.medio = `${NOMBRES_PASARELA[pago.proveedor]} · ${ETIQUETA_ESTADO[pago.estado]}`;
    ficha.filas.push(
      { label: 'Comisión', value: soles(pago.comisionMonto) },
      { label: 'Neto', value: soles(pago.montoNeto) },
      { label: 'Referencia', value: pago.referenciaExterna || '—' }
    );
  }
  return {
    id: v.id || `venta-${i}`,
    titulo: tituloVenta(v),
    cuando: fechaFlujo(v.createdAt),
    medio: pago ? ficha.medio : medio(v.canal),
    monto: Number(v.montoTotal || 0),
    tono: fiado || (pago && pago.estado !== 'settled' && pago.estado !== 'failed') ? 'warning' : pago?.estado === 'failed' ? 'danger' : 'success',
    ficha,
  };
}

function lineaCaja(m: MovimientoCaja, i: number): Linea {
  const salida = m.tipo === 'gasto';
  const ficha = fichaCaja(m);
  return {
    id: m.id || `caja-${i}`,
    titulo: ficha.titulo,
    cuando: fechaFlujo(m.createdAt),
    medio: ficha.medio,
    monto: Number(m.monto || 0),
    tono: salida ? 'danger' : 'success',
    ficha,
  };
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-ds-4 py-ds-3 border-b border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] last:border-0">
      <Text variant="caption">{label}</Text>
      <Text variant="body" className="text-right">
        {value}
      </Text>
    </div>
  );
}

function ordenar(ventas: VentaFlujo[], caja: MovimientoCaja[], pagos: PagoVista[] = []) {
  const porVenta = new Map(pagos.filter((p) => p.ventaId).map((p) => [p.ventaId, p]));
  const lineasVenta = ventas.map((v, i) => ({ createdAt: v.createdAt, linea: lineaVenta(v, i, v.id ? porVenta.get(v.id) : undefined) }));
  const lineasCaja = caja.map((m, i) => ({ createdAt: m.createdAt, linea: lineaCaja(m, i) }));
  return [...lineasVenta, ...lineasCaja]
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .map((fila) => fila.linea);
}

export function MovimientosLista({
  ventas,
  caja,
  pagos = [],
  loading,
  vacio,
  titulo,
  limite,
  pie,
}: {
  ventas: VentaFlujo[];
  caja: MovimientoCaja[];
  pagos?: PagoVista[];
  loading: boolean;
  vacio: string;
  titulo?: string;
  limite?: number;
  pie?: ReactNode;
}) {
  const [abierta, setAbierta] = useState<Ficha | null>(null);
  const filas = useMemo(() => {
    const lineas = ordenar(ventas, caja, pagos);
    return limite ? lineas.slice(0, limite) : lineas;
  }, [ventas, caja, pagos, limite]);

  return (
    <div>
      <Card className="p-ds-4">
        {titulo ? (
          <Text as="h2" variant="headline" className="mb-ds-3">
            {titulo}
          </Text>
        ) : null}
        {filas.length === 0 && !loading && <Text variant="caption">{vacio}</Text>}
        {filas.map((fila) => (
          <button
            key={fila.id}
            type="button"
            onClick={() => setAbierta(fila.ficha)}
            className={`flex w-full items-center justify-between gap-3 border-t border-[#E4E7EC] py-3 text-left first:border-0 hover:bg-[#F7F8FA] ${
              fila.tono === 'warning' ? 'bg-[#FFF9EE]' : ''
            }`}
          >
            <span className="min-w-0">
              <Text as="span" variant="body" className="block truncate">
                {fila.titulo}
              </Text>
              <Text as="span" variant="caption" className="mt-ds-1 flex items-center gap-ds-2">
                {fila.cuando}
                <Badge variant={fila.tono === 'warning' ? 'warning' : 'default'}>{fila.medio}</Badge>
              </Text>
            </span>
            <Text
              as="span"
              variant="body"
              className={`shrink-0 text-[15px] font-semibold tabular-nums ${
                fila.tono === 'warning' ? 'text-[#8A6A00]' : fila.tono === 'danger' ? 'text-[#D92D20]' : 'text-[#008060]'
              }`}
            >
              {soles(fila.monto)}
            </Text>
          </button>
        ))}
        {pie}
      </Card>

      {abierta && (
        <div
          className="fixed inset-0 z-40 bg-black/55 flex items-end sm:items-center justify-center p-ds-4"
          onClick={() => setAbierta(null)}
        >
          <Card className="w-full max-w-md p-ds-5" onClick={(e) => e.stopPropagation()}>
            <Text variant="caption">{abierta.medio}</Text>
            <Text as="h3" variant="title" className="mt-ds-1">
              {abierta.titulo}
            </Text>
            <div className="mt-ds-4">
              {abierta.filas.map((fila) => (
                <Dato key={fila.label} label={fila.label} value={fila.value} />
              ))}
            </div>
            <Button variant="primary" className="w-full h-11 mt-ds-5" onClick={() => setAbierta(null)}>
              Cerrar
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

export function FlujoMovimientos({
  filas,
  caja,
  pagos = [],
  loading,
}: {
  filas: VentaFlujo[];
  caja: MovimientoCaja[];
  pagos?: PagoVista[];
  loading: boolean;
}) {
  return (
    <MovimientosLista
      ventas={filas}
      caja={caja}
      pagos={pagos}
      loading={loading}
      titulo="Entradas y salidas"
      vacio="No hay entradas ni salidas en este período."
      limite={TAMANO}
      pie={
        <div className="flex justify-center pt-2">
          <Link href="/flujo-de-caja/movimientos" className="text-[13px] font-medium tracking-[-0.01em] text-primary">
            Ver más movimientos
          </Link>
        </div>
      }
    />
  );
}
