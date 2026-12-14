import type { VentaEspera } from '@/lib/pos/espera';

export function PosEspera({
  nota,
  onNota,
  espera,
  puedePausar,
  onPausar,
  onRetomar,
  onQuitar,
  onPrecio,
  onDevolver,
}: {
  nota: string;
  onNota: (v: string) => void;
  espera: VentaEspera[];
  puedePausar: boolean;
  onPausar: () => void;
  onRetomar: (id: string) => void;
  onQuitar: (id: string) => void;
  onPrecio: () => void;
  onDevolver: () => void;
}) {
  return (
    <div className="mb-3 space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onPausar}
          disabled={!puedePausar}
          className="h-11 rounded-xl bg-[#F1F2F4] text-[13px] font-medium text-[#1A1A1A] disabled:opacity-40"
        >
          Espera{espera.length ? ` ${espera.length}` : ''}
        </button>
        <button type="button" onClick={onPrecio} className="h-11 rounded-xl bg-[#F1F2F4] text-[13px] font-medium">
          Precio
        </button>
        <button type="button" onClick={onDevolver} className="h-11 rounded-xl bg-[#F1F2F4] text-[13px] font-medium">
          Devolver
        </button>
      </div>
      {puedePausar ? (
        <input
          value={nota}
          onChange={(e) => onNota(e.target.value)}
          placeholder="Nota de esta venta"
          className="h-11 w-full rounded-xl border border-[#E3E3E3] bg-white px-3 text-[13px]"
        />
      ) : null}
      {espera.length ? (
        <div className="space-y-1.5">
          {espera.map((row) => {
            const total = row.items.reduce((acc, i) => acc + i.precio * i.quantity, 0);
            return (
              <div key={row.id} className="flex items-center gap-2 rounded-xl border border-[#E3E3E3] bg-white px-3 py-2">
                <button type="button" onClick={() => onRetomar(row.id)} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-[13px] font-medium">{row.nota || `${row.items.length} ítems`}</p>
                  <p className="text-[11px] text-[#616161]">
                    {row.ubicacion} · S/ <span className="tabular-nums">{total.toFixed(2)}</span>
                  </p>
                </button>
                <button type="button" className="h-10 px-2 text-[12px] text-[#616161]" onClick={() => onQuitar(row.id)}>
                  Quitar
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
