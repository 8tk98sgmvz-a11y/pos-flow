import type { HTMLAttributes, ReactNode } from 'react';

const variants = {
  default: 'glass-chip text-foreground',
  success: 'glass-chip-ok',
  warning: 'glass-chip-warn',
  danger: 'glass-chip-bad',
};

export type BadgeVariant = keyof typeof variants;

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  children: ReactNode;
};

export function Badge({ variant = 'default', className = '', children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-ds-2 py-ds-1 rounded-ds-sm text-caption font-medium tracking-[0.01em] ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
