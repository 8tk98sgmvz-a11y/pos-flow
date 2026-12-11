import type { ElementType, ReactNode } from 'react';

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
}: {
  as?: ElementType;
  edge?: keyof typeof edges;
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={`glass-nav ${edges[edge]} ${className}`.trim()}>{children}</Tag>;
}
