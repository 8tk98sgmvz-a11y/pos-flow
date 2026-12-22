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
    <div className="flex flex-col gap-2 border-t border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] px-4 py-3.5 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="text-callout font-medium leading-tight text-foreground">{titulo}</p>
        <p className="mt-0.5 text-footnote leading-snug text-muted">{ayuda}</p>
      </div>
      <div className="w-full min-w-0 sm:w-auto sm:shrink-0">{children}</div>
    </div>
  );
}
