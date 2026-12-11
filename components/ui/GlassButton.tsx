import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

const variants = {
  primary: 'glass-button glass-button-primary',
  secondary: 'glass-button glass-button-secondary',
  ghost: 'glass-button',
  danger: 'glass-button glass-button-danger',
} as const;

export type GlassButtonVariant = keyof typeof variants;

export function glassButtonClass(variant: GlassButtonVariant = 'ghost', className = '') {
  return `${variants[variant]} ${className}`.trim();
}

export function GlassButton({
  variant = 'ghost',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: GlassButtonVariant }) {
  return <button type={type} className={glassButtonClass(variant, className)} {...props} />;
}

export function GlassButtonLink({
  href,
  variant = 'ghost',
  className = '',
  children,
}: {
  href: string;
  variant?: GlassButtonVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={glassButtonClass(variant, className)}>
      {children}
    </Link>
  );
}
