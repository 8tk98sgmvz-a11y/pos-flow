export function PosTotals({ total }: { total: number }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-[#D0D5DD] bg-[#F7F8FA] px-3 py-3">
      <div className="flex items-center justify-between text-[13px]">
        <span className="text-[#616161]">Subtotal</span>
        <span className="font-medium tabular-nums tracking-[-0.01em] text-[#1A1A1A]">
          <span className="mr-1 text-[11px] text-[#616161]">S/</span>
          {total.toFixed(2)}
        </span>
      </div>
      <div className="flex items-center justify-between text-[13px]">
        <span className="text-[#616161]">Descuento</span>
        <span className="tabular-nums text-[#616161]">
          <span className="mr-1 text-[11px]">S/</span>0.00
        </span>
      </div>
      <div className="flex items-baseline justify-between pt-1">
        <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#1A1A1A]">Total</span>
        <span className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-[#1A1A1A]">
          <span className="mr-1.5 align-baseline text-[14px] font-semibold text-[#616161]">S/</span>
          {total.toFixed(2)}
        </span>
      </div>
    </div>
  );
}
