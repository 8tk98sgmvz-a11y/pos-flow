'use client';

export function SettingsLinkRow({
  label,
  ayuda,
  valor,
  onClick,
}: {
  label: string;
  ayuda: string;
  valor?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F1F2F4]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-[#1A1A1A]">{label}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-[#616161]">{ayuda}</span>
      </span>
      {valor ? (
        <span className="max-w-[7rem] shrink-0 truncate text-[12px] tabular-nums text-[#616161]">{valor}</span>
      ) : null}
      <span className="shrink-0 text-[#616161]">›</span>
    </button>
  );
}
