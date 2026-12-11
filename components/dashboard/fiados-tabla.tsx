import type { CuentaPorCobrar } from '@/lib/cxc';
import { fmtFiado } from '@/lib/fiados/formato';
import { Button, Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '@/components/ui';

export function FiadosTabla({
  filas,
  onCobrar,
  onWhatsApp,
}: {
  filas: CuentaPorCobrar[];
  onCobrar: (row: CuentaPorCobrar) => void;
  onWhatsApp: (row: CuentaPorCobrar) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-t-0">
          <TableHead>Cliente</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead className="text-right" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.length === 0 && <TableEmpty colSpan={3}>Nadie debe.</TableEmpty>}
        {filas.map((r) => (
          <TableRow key={r.id} className="border-white/5">
            <TableCell>
              <p className="leading-tight">{r.cliente}</p>
              <p className="text-[11px] text-muted">{r.descripcion}</p>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap font-mono">
              S/ {fmtFiado(Number(r.monto || 0))}
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  variant="primary"
                  onClick={() => onCobrar(r)}
                  disabled={r.estado === 'PAGADA'}
                  className="h-8 px-2 text-[11px]"
                >
                  Cobrar
                </Button>
                <Button variant="ghost" onClick={() => onWhatsApp(r)} className="h-8 px-2 text-[11px]">
                  WA
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
