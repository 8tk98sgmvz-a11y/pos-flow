'use client';

import { useState, type ChangeEvent } from 'react';
import { EscanerCodigo } from '@/components/inventario/escaner-codigo';
import { prepararFeedback } from '@/lib/feedback';
import { Button, Input, Text } from '@/components/ui';
import { PosModal } from './pos-modal';

export function PosProductModal({
  ubicacion,
  nombre,
  precio,
  costo,
  stock,
  sku,
  barcode,
  onNombre,
  onPrecio,
  onCosto,
  onStock,
  onSku,
  onCodigo,
  onCancel,
  onSave,
}: {
  ubicacion: string;
  nombre: string;
  precio: string;
  costo: string;
  stock: string;
  sku: string;
  barcode?: string;
  onNombre: (v: string) => void;
  onPrecio: (v: string) => void;
  onCosto: (v: string) => void;
  onStock: (v: string) => void;
  onSku: (v: string) => void;
  onCodigo: (codigo: string) => void;
  onImageChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const lugar = ubicacion === 'Almacén' ? 'ALMACÉN' : 'TIENDA';
  const [escaner, setEscaner] = useState(false);
  const codigo = barcode || sku;
  const precioN = Number(precio || 0);
  const costoN = Number(costo || 0);
  const margen = precioN > 0 && costo !== '' ? precioN - costoN : null;

  return (
    <>
      <PosModal>
        <p className="text-[11px] font-semibold tracking-[0.04em] text-[#616161]">Registrando en {lugar}</p>
        <Text as="h2" variant="headline" className="mt-1">
          Nuevo producto
        </Text>
        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={() => {
              prepararFeedback();
              setEscaner(true);
            }}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white"
          >
            Escanear
          </button>
          {codigo ? (
            <p className="truncate font-mono text-[12px] text-[#616161]">Código {codigo}</p>
          ) : (
            <p className="text-[12px] text-[#616161]">Escanea el código o escríbelo en SKU.</p>
          )}
          <Input value={nombre} onChange={(e) => onNombre(e.target.value)} placeholder="Nombre" />
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#616161]">Precio</span>
              <Input type="number" value={precio} onChange={(e) => onPrecio(e.target.value)} placeholder="Precio" />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#616161]">Costo</span>
              <Input type="number" value={costo} onChange={(e) => onCosto(e.target.value)} placeholder="Costo" />
            </label>
          </div>
          {margen != null ? (
            <p className="text-[12px] tabular-nums text-[#616161]">
              Margen S/ {margen.toFixed(2)}
              {precioN > 0 ? ` · ${Math.round((margen / precioN) * 100)}%` : ''}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" value={stock} onChange={(e) => onStock(e.target.value)} placeholder="Stock" />
            <Input value={sku} onChange={(e) => onSku(e.target.value)} placeholder="SKU" />
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <Button variant="ghost" className="h-10 flex-1 text-xs" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" className="h-10 flex-1 text-xs" onClick={onSave}>
            Guardar
          </Button>
        </div>
      </PosModal>
      {escaner ? (
        <EscanerCodigo
          onCerrar={() => setEscaner(false)}
          onCodigo={(valor) => {
            onCodigo(valor);
            setEscaner(false);
          }}
        />
      ) : null}
    </>
  );
}
