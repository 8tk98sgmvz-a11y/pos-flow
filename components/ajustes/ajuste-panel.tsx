import type { ReactNode } from 'react';

export function AjustePanel({
  titulo,
  ayuda,
  children,
  pie,
}: {
  titulo: string;
  ayuda: string;
  children: ReactNode;
  pie?: ReactNode;
}) {
  return (
    <section className="glass-card">
      <header className="px-5 pb-3 pt-4">
        <h2 className="text-headline text-foreground">{titulo}</h2>
        <p className="mt-1 text-caption text-muted">{ayuda}</p>
      </header>
      {children}
      {pie}
    </section>
  );
}
