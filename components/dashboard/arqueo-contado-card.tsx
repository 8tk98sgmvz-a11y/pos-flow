import { ArqueoButton } from './arqueo-button';
import { ArqueoCard } from './arqueo-card';

export function ArqueoContadoCard({
  value,
  onChange,
  onSave,
}: {
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
}) {
  return (
    <ArqueoCard>
      <p className="mb-2 text-[13px] text-[#616161]">¿Cuánto hay en el cajón?</p>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type="number"
        inputMode="decimal"
        className="h-12 w-full rounded-xl border border-[#D0D5DD] bg-[#F7F8FA] px-3 text-[22px] font-semibold tabular-nums text-[#1A1A1A] outline-none focus:border-[#1A1A1A]"
        placeholder="0.00"
      />
      <ArqueoButton variant="primary" onClick={onSave}>
        Cerrar arqueo
      </ArqueoButton>
    </ArqueoCard>
  );
}
