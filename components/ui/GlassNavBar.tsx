import type { ElementType, HTMLAttributes, ReactNode } from 'react';

const edges = {
  top: 'border-b',
  bottom: 'border-t',
  start: 'border-r',
  none: '',
} as const;

export function GlassNavBar({
  as: Tag = 'div',
  edge = 'none',
  className = '',
  children,
  ...rest
}: {
  as?: ElementType;
  edge?: keyof typeof edges;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`glass-nav ${edges[edge]} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
