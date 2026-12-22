import { Card, Text } from '@/components/ui';

export function MetricaFinanza({
  label,
  value,
  nota,
  tono,
}: {
  label: string;
  value: string;
  nota: string;
  tono?: 'ok' | 'bad';
}) {
  const color = tono === 'ok' ? 'text-[#008060]' : tono === 'bad' ? 'text-[#d92d20]' : 'text-[#1A1A1A]';
  const borde = tono === 'ok' ? 'border-l-[#008060]' : tono === 'bad' ? 'border-l-[#d92d20]' : 'border-l-[#1A1A1A]';
  return (
    <Card className={`border-l-4 p-4 ${borde}`}>
      <Text variant="caption">{label}</Text>
      <Text as="p" variant="large" className={`mt-2 tabular-nums ${color}`}>
        {value}
      </Text>
      <Text variant="caption" className="mt-2">
        {nota}
      </Text>
    </Card>
  );
}
