import type { HTMLAttributes, ReactNode } from 'react';

const styles = {
  large: 'text-[28px] font-semibold tracking-[-0.02em] text-[#1A1A1A]',
  title: 'text-[20px] font-semibold tracking-[-0.02em] text-[#1A1A1A]',
  headline: 'text-[14px] font-semibold tracking-[-0.01em] text-[#1A1A1A]',
  body: 'text-[13px] text-[#1A1A1A]',
  caption: 'text-[12px] text-[#616161]',
} as const;

export type TextVariant = keyof typeof styles;

const tags = {
  large: 'p',
  title: 'h1',
  headline: 'h2',
  body: 'p',
  caption: 'p',
} as const;

type TextTag = 'h1' | 'h2' | 'h3' | 'p' | 'span';

export function Text({
  variant = 'body',
  as,
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  variant?: TextVariant;
  as?: TextTag;
  children: ReactNode;
}) {
  const Tag = as || tags[variant];
  return (
    <Tag className={`${styles[variant]} ${className}`} {...props}>
      {children}
    </Tag>
  );
}
