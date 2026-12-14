'use client';

import { PosModal } from './pos-modal';

export type LinkEnPantalla = {
  pagoId: string;
  url: string;
  qr?: string;
  estado: string;
  nombre: string;
  montoBruto: number;
  comisionPct: number;
  comisionMonto: number;
  montoNeto: number;
};

export function PosLinkModal({
  link,
  onCerrar,
}: {
  link: LinkEnPantalla;
  onCerrar: () => void;
}) {
  const pagado = link.estado === 'paid' || link.estado === 'settled';
  const fallo = link.estado === 'failed' || link.estado === 'refunded';
  const copiar = () => {
    void navigator.clipboard?.writeText(link.url);
  };

  return (
    <PosModal>
      <div className="space-y-4 text-[#202223]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold">{link.nombre}</h2>
            <p className="mt-0.5 text-[13px] text-[#616161]">
              {pagado ? 'Pagado' : fallo ? 'No se completó' : 'Esperando pago…'}
            </p>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${
              pagado ? 'bg-[#CDFEE1] text-[#0C5132]' : fallo ? 'bg-[#FEE9E8] text-[#8E1F0B]' : 'bg-[#FFEF9D] text-[#4F4700]'
            }`}
          >
            {pagado ? 'Pagado' : fallo ? 'Fallido' : 'Pendiente'}
          </span>
        </div>

        {link.qr && !pagado ? (
          <img src={link.qr} alt="Código QR para pagar" className="mx-auto h-56 w-56 rounded-lg border border-[#E3E3E3] bg-white" />
        ) : null}

        <div className="space-y-1 text-[13px]">
          <div className="flex justify-between text-[#616161]">
            <span>Bruto</span>
            <span className="tabular-nums text-[#202223]">S/ {link.montoBruto.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-[#616161]">
            <span>Comisión {link.comisionPct}%</span>
            <span className="tabular-nums">− S/ {link.comisionMonto.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E3E3E3] pt-1.5 font-semibold">
            <span>Neto a liquidar</span>
            <span className="tabular-nums">S/ {link.montoNeto.toFixed(2)}</span>
          </div>
        </div>

        {!pagado && !fallo ? (
          <div className="flex gap-2">
            <input readOnly value={link.url} className="h-9 min-w-0 flex-1 rounded-lg border border-[#C9CCCF] bg-white px-2 text-[12px]" />
            <button type="button" onClick={copiar} className="h-9 shrink-0 rounded-lg border border-[#C9CCCF] bg-white px-3 text-[13px] font-medium">
              Copiar
            </button>
          </div>
        ) : null}

        {pagado ? (
          <p className="rounded-lg bg-[#CDFEE1] px-3 py-2 text-[13px] text-[#0C5132]" role="status">
            Pago confirmado. El stock ya se descontó y el neto queda por liquidar.
          </p>
        ) : (
          <p className="text-[12px] leading-4 text-[#616161]">
            El cliente escanea el QR o abre el enlace. La venta no entra a caja hasta que la pasarela confirme.
          </p>
        )}

        <button type="button" onClick={onCerrar} className="h-10 w-full rounded-lg bg-[#1A1A1A] text-[14px] font-medium text-white">
          {pagado || fallo ? 'Cerrar' : 'Cancelar cobro'}
        </button>
      </div>
    </PosModal>
  );
}
