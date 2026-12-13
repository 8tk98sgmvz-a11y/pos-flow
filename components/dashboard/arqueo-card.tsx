import type { ReactNode } from 'react';

export function ArqueoCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-[#D0D5DD] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.06)] ${className}`}>
      {children}
    </div>
  );
}
