export function PosProductCard({
  nombre,
  precio,
  stock,
  onAdd,
}: {
  nombre: string;
  precio: number;
  costo?: number;
  stock: number;
  sku?: string;
  onAdd: () => void;
  onRestock?: () => void;
}) {
  const n = Number(stock || 0);
  const ok = n > 0;

  return (
    <button
      type="button"
      onClick={onAdd}
      className="flex h-auto w-full flex-col items-start gap-1.5 rounded-2xl border border-[#E3E3E3] bg-white px-3 py-3 text-left transition hover:bg-[#F1F2F4]"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1F2F4] text-[12px] font-semibold text-[#616161]">
        {String(nombre || '?').slice(0, 1).toUpperCase()}
      </span>
      <span className="w-full truncate text-[13px] font-semibold tracking-[-0.01em] text-[#1A1A1A]">
        {nombre}
      </span>
      <span className="text-[15px] font-semibold tabular-nums tracking-[-0.02em] text-[#1A1A1A]">
        <span className="mr-1 text-[11px] font-semibold text-[#616161]">S/</span>
        {Number(precio || 0).toFixed(2)}
      </span>
      <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-[#616161]">
        <span className={ok ? 'text-[#008060]' : 'text-[#d92d20]'}>●</span>
        {ok ? `${n} disponibles` : 'Agotado'}
      </span>
    </button>
  );
}
