'use client';

import { useEffect, useState } from 'react';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Badge, Card, Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow, Text } from '@/components/ui';
import { listarProductosFinanza, type ProductoFinanza } from '@/lib/finanzas/productos';
import { readPnlCache, resumenPnl, soles, type ResumenPnl } from '@/lib/pnl';

export default function MargenFinanzasPage() {
  const [pnl, setPnl] = useState<ResumenPnl | null>(() => readPnlCache());
  const [productos, setProductos] = useState<ProductoFinanza[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    void Promise.all([resumenPnl(), listarProductosFinanza()])
      .then(([resumen, filas]) => {
        setPnl(resumen);
        setProductos([...filas].sort((a, b) => b.margenPct - a.margenPct));
      })
      .catch(() => {
        setPnl(null);
        setProductos([]);
      })
      .finally(() => setListo(true));
  }, []);

  return (
    <FlujoShell>
      <FastBackLink href="/flujo-de-caja/finanzas" className="text-caption text-primary">
        ← Finanzas
      </FastBackLink>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-ds-3 max-w-xl mt-ds-4 mb-ds-4">
        <Card className="p-ds-5">
          <Text variant="caption">Margen del negocio</Text>
          <Text variant="title" className="mt-ds-2">
            {pnl ? `${pnl.margen.toFixed(1)}%` : '—'}
          </Text>
        </Card>
        <Card className="p-ds-5">
          <Text variant="caption">Utilidad bruta</Text>
          <Text variant="title" className="mt-ds-2">
            {pnl ? soles(pnl.utilidadBruta) : '—'}
          </Text>
        </Card>
      </div>
      <Table>
        <TableHeader>
          <tr>
            <TableHead>Producto</TableHead>
            <TableHead className="text-right">Venta</TableHead>
            <TableHead className="text-right">Margen</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {!listo && <TableEmpty colSpan={3}>Cargando…</TableEmpty>}
          {listo && productos.length === 0 && <TableEmpty colSpan={3}>Todavía no hay ventas para calcular margen.</TableEmpty>}
          {productos.map((producto) => (
            <TableRow key={producto.producto}>
              <TableCell>{producto.producto}</TableCell>
              <TableCell className="text-right">S/ {producto.total.toFixed(2)}</TableCell>
              <TableCell className="text-right">
                <Badge variant={producto.margen >= 0 ? 'success' : 'danger'}>
                  {producto.margenPct.toFixed(1)}%
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </FlujoShell>
  );
}
