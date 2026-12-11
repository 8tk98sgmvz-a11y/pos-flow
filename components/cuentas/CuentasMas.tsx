'use client';

export function CuentasMas({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Nueva cuenta"
      onClick={onClick}
      className="glass-button flex h-10 w-10 items-center justify-center p-0 text-[22px] leading-none text-[#008060]"
    >
      +
    </button>
  );
}
