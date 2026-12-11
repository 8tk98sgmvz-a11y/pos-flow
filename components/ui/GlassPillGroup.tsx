import type { ReactNode } from 'react';

export type GlassOption<T extends string> = { id: T; label: ReactNode };

export function GlassPillGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  grid = false,
  className = '',
}: {
  options: GlassOption<T>[];
  value: T;
  onChange: (id: T) => void;
  label?: string;
  grid?: boolean;
  className?: string;
}) {
  const layout = grid ? 'glass-pills glass-pills-grid' : 'glass-pills';

  return (
    <div role="group" aria-label={label} className={`${layout} ${className}`.trim()}>
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={active ? 'glass-pill glass-pill-active' : 'glass-pill'}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
