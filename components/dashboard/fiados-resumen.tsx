import { Input } from '@/components/ui';
import { fmtFiado } from '@/lib/fiados/formato';

export function FiadosResumen({
  total,
  cantidad,
  q,
  onQ,
}: {
  total: number;
  cantidad: number;
  q: string;
  onQ: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <p className="text-[13px] text-muted shrink-0">
        S/ {fmtFiado(total)} · {cantidad}
      </p>
      <Input value={q} onChange={(e) => onQ(e.target.value)} placeholder="Buscar" className="h-9 max-w-xs" />
    </div>
  );
}
