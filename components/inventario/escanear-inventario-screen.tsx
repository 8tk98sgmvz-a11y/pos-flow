'use client';

import { useRouter } from 'next/navigation';
import { EscanerPantalla } from '@/components/inventario/escaner-pantalla';
import type { LineaSesion } from '@/lib/inventario/sesion-escaner';

export const VENTA_ESCANER_KEY = 'posflow_venta_escaner';

export function guardarVentaEscaneada(lineas: LineaSesion[]) {
  const filas = lineas.map((l) => ({
    id: l.producto.id,
    nombre: l.producto.nombre,
    precio: l.importeVariable > 0 ? l.importeVariable / Math.max(1, l.cantidad) : l.producto.precio,
    costo: l.producto.costo,
    stock: l.producto.stock,
    stockAlmacen: l.producto.stockAlmacen,
    sku: l.producto.sku,
    barcode: l.producto.barcode,
    imagen: l.producto.imagen,
    cantidad: l.pesoKg > 0 ? l.pesoKg : l.cantidad || l.series.length,
  }));
  sessionStorage.setItem(VENTA_ESCANER_KEY, JSON.stringify(filas));
}

export function EscanearInventarioScreen() {
  const router = useRouter();
  return (
    <EscanerPantalla
      modoInicial="ingreso"
      onCerrar={() => router.push('/productos')}
      onConfirmarVenta={(lineas) => {
        guardarVentaEscaneada(lineas);
        router.push('/pos');
      }}
    />
  );
}
