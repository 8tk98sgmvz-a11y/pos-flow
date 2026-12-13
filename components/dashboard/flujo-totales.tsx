import { Card, Text } from '@/components/ui';

export function FlujoTotales({
  entradas,
  cobradas,
  fiadosMonto,
  fiadosN,
}: {
  entradas: number;
  cobradas: number;
  fiadosMonto: number;
  fiadosN: number;
}) {
  return (
    <div className="mb-ds-5 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
      <Card className="border-l-4 border-l-[#008060] p-4">
        <Text variant="caption">Entra a caja</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#008060]">
          S/ {entradas.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          {cobradas} cobros · efectivo, Yape, Plin o tarjeta
        </Text>
      </Card>
      <Card className="border-l-4 border-l-[#B98900] p-4">
        <Text variant="caption">Por cobrar · no entra a caja</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#8A6A00]">
          S/ {fiadosMonto.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          {fiadosN} fiados del período
        </Text>
      </Card>
    </div>
  );
}
