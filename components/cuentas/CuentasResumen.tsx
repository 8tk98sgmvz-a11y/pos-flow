'use client';

export function CuentasResumen({
  total,
  meta,
  onNueva,
}: {
  total: string;
  meta: string;
  onNueva: () => void;
}) {
  return (
    <div className="flex items-end justify-between gap-3 px-0.5">
      <div className="min-w-0">
        <p className="text-[26px] font-semibold leading-none tracking-tight text-foreground">{total}</p>
        <p className="mt-1 text-[12px] text-muted">{meta}</p>
      </div>
      <button type="button" onClick={onNueva} className="shrink-0 pb-0.5 text-[12px] font-medium text-[#008060]">
        + Nueva cuenta
      </button>
    </div>
  );
}
