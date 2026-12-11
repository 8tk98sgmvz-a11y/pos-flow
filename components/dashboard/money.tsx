export function Money({
  value,
  color = 'text-[#1A1A1A]',
  size = 'lg',
}: {
  value: string | number;
  color?: string;
  size?: 'md' | 'lg' | 'xl';
}) {
  const amount = typeof value === 'number' ? value.toFixed(2) : value;
  const sizeClass =
    size === 'xl'
      ? 'text-[28px]'
      : size === 'md'
        ? 'text-[18px]'
        : 'text-[22px]';

  return (
    <p className={`${sizeClass} font-semibold leading-none tracking-[-0.03em] tabular-nums ${color}`}>
      <span className="mr-1 align-baseline text-[0.55em] font-semibold text-[#616161]">S/</span>
      <span className="text-inherit">{amount}</span>
    </p>
  );
}
