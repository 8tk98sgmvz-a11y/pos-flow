'use client';

import { useCuentaPanel } from '@/lib/cuentas/use-panel';
import { etiquetaVence, fechaTope, totalVencido } from '@/lib/cuentas/vence';
import { fmtFiado } from '@/lib/fiados/formato';
import { useFiados, type FiadoFiltro } from '@/lib/fiados/use-fiados';
import { CuentasDetalle } from './CuentasDetalle';
import { CuentasPanel } from './CuentasPanel';
import { CuentasTarjeta } from './CuentasTarjeta';

const FILTROS: { id: FiadoFiltro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendiente', label: 'Con Fiado Pendiente' },
  { id: 'aldia', label: 'Al día' },
];

export function CuentasCobrar({ onNueva }: { onNueva: () => void }) {
  const { filtradas, cargar, filtro, setFiltro, q, setQ, total } = useFiados();
  const { sel, setSel, saldos, abonados, listo } = useCuentaPanel('cxc', filtradas, cargar);
  const vencido = totalVencido(
    filtradas
      .filter((r) => r.estado === 'ABIERTA')
      .map((r) => ({ id: r.id, monto: Number(r.monto || 0), fecha: fechaTope(r.createdAt) })),
    saldos
  );

  return (
    <>
      <div className="mb-2.5 flex flex-col gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar cliente…"
          className="h-10 w-full rounded-xl border border-[#E3E3E3] bg-white px-3 text-[13px] outline-none focus:border-[#1A1A1A]"
        />
        <div className="flex gap-1 overflow-x-auto">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id)}
              className={`h-8 shrink-0 rounded-full px-3 text-[12px] font-medium ${
                filtro === f.id ? 'bg-[#F1F2F4] text-[#1A1A1A]' : 'text-[#616161] hover:bg-[#F1F2F4]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <CuentasPanel
        total={`S/ ${fmtFiado(total)}`}
        meta={`${filtradas.length} cuentas · S/ ${fmtFiado(vencido)} vencido`}
        vacio={
          filtro === 'aldia'
            ? 'Sin clientes al día aún.'
            : filtro === 'todos'
              ? 'Sin cuentas de clientes.'
              : 'Nadie debe en fiados.'
        }
        empty={!filtradas.length}
        onNueva={onNueva}
      >
        {filtradas.map((r) => {
          const saldo = r.estado === 'PAGADA' ? 0 : saldos[r.id] ?? Number(r.monto || 0);
          const abonado = abonados[r.id] || 0;
          const v = etiquetaVence(fechaTope(r.createdAt));
          const alDia = r.estado === 'PAGADA' || saldo <= 0;
          return (
            <CuentasTarjeta
              key={r.id}
              nombre={r.cliente}
              estado={alDia ? 'Al día' : v.texto}
              tono={alDia ? 'muted' : v.tono}
              monto={`S/ ${fmtFiado(saldo)}`}
              abonado={abonado > 0 ? `Abonado S/ ${fmtFiado(abonado)}` : undefined}
              accion={alDia ? 'Ver' : 'Cobrar'}
              onAbrir={() => setSel(r)}
              onAccion={() => setSel(r)}
            />
          );
        })}
      </CuentasPanel>
      {sel ? (
        <CuentasDetalle
          lado="cxc"
          id={sel.id}
          nombre={sel.cliente}
          montoOriginal={Number(sel.monto || 0)}
          onCerrar={() => setSel(null)}
          onListo={listo}
        />
      ) : null}
    </>
  );
}
