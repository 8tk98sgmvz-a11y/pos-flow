import { Text } from '@/components/ui';

export function PosCartLine({
  nombre,
  quantity,
  precio,
  onMas,
  onMenos,
}: {
  nombre: string;
  quantity: number;
  precio: number;
  onMas?: () => void;
  onMenos?: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <Text as="p" variant="caption" className="truncate font-medium text-[#1A1A1A]">
          {nombre}
        </Text>
        <Text as="p" variant="caption" className="tabular-nums text-[#616161]">
          S/ {precio.toFixed(2)} c/u
        </Text>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Bajar cantidad"
          onClick={onMenos}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E3E3E3] bg-[#F1F2F4] text-[16px] text-[#1A1A1A] active:bg-[#E3E3E3]"
        >
          −
        </button>
        <span className="min-w-[1.5rem] text-center text-[14px] font-semibold tabular-nums text-[#1A1A1A]">
          {quantity}
        </span>
        <button
          type="button"
          aria-label="Subir cantidad"
          onClick={onMas}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E3E3E3] bg-[#1A1A1A] text-[16px] font-semibold text-white active:bg-[#303030]"
        >
          +
        </button>
      </div>
      <Text
        as="span"
        variant="caption"
        className="w-[4.5rem] shrink-0 text-right text-[13px] font-semibold tabular-nums text-[#1A1A1A]"
      >
        S/ {(precio * quantity).toFixed(2)}
      </Text>
    </div>
  );
}
