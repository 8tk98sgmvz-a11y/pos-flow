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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-ds-3 mb-ds-5 max-w-3xl">
      <Card className="p-ds-4">
        <Text variant="caption">Entradas cobradas</Text>
        <Text as="p" variant="title" className="text-success mt-ds-1">
          S/ {entradas.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-ds-2">
          {cobradas} ventas
        </Text>
      </Card>
      <Card className="p-ds-4">
        <Text variant="caption">Por cobrar del período</Text>
        <Text as="p" variant="title" className="text-warning mt-ds-1">
          S/ {fiadosMonto.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-ds-2">
          {fiadosN} no entran a caja
        </Text>
      </Card>
    </div>
  );
}
