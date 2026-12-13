import { ArqueoButton } from './arqueo-button';
import { ArqueoCard } from './arqueo-card';

export function ArqueoSistemaCard({
  value,
  mostrar,
  onToggle,
}: {
  value: string;
  mostrar: boolean;
  onToggle: () => void;
}) {
  return (
    <ArqueoCard>
      <p className="mb-2 text-[13px] text-[#616161]">Efectivo que el sistema espera en caja</p>
      <p className="text-[32px] font-semibold tabular-nums tracking-[-0.03em] text-[#1A1A1A]">
        {mostrar ? value : '••••••'}
      </p>
      <ArqueoButton variant="ghost" onClick={onToggle}>
        {mostrar ? 'Ocultar' : 'Mostrar al dueño'}
      </ArqueoButton>
    </ArqueoCard>
  );
}
