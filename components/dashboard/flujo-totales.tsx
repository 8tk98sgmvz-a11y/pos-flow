import { Card, Text } from '@/components/ui';

export function FlujoTotales({
  enCaja,
  cobradas,
  porLiquidarNeto,
  porLiquidarBruto,
  comisiones,
  fiadosMonto,
  fiadosN,
}: {
  enCaja: number;
  cobradas: number;
  porLiquidarNeto: number;
  porLiquidarBruto: number;
  comisiones: number;
  fiadosMonto: number;
  fiadosN: number;
}) {
  return (
    <div className="mb-ds-5 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
      <Card className="border-l-4 border-l-[#008060] p-4">
        <Text variant="caption">En caja</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#008060]">
          S/ {enCaja.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          {cobradas} cobros · efectivo, Yape, Plin y neto ya liquidado
        </Text>
      </Card>
      <Card className="border-l-4 border-l-[#2C6ECB] p-4">
        <Text variant="caption">Por liquidar · pasarela</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#1F4E9A]">
          S/ {porLiquidarNeto.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          Neto pendiente · bruto S/ {porLiquidarBruto.toFixed(2)}
        </Text>
      </Card>
      <Card className="border-l-4 border-l-[#8A6A00] p-4">
        <Text variant="caption">Comisiones</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#8A6A00]">
          S/ {comisiones.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          Retenido por la pasarela sobre el bruto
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
