import type { ReactNode } from 'react';

export function SettingsRow({
  titulo,
  ayuda,
  children,
}: {
  titulo: string;
  ayuda: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] px-4 py-3.5 first:border-t-0">
      <div className="min-w-0">
        <p className="text-callout font-medium leading-tight text-foreground">{titulo}</p>
        <p className="mt-0.5 text-footnote leading-snug text-muted">{ayuda}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
