import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'gold' | 'navy' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dotColor?: string;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-muted text-text-secondary border-border-default',
  gold: 'bg-accent-gold-soft text-accent-gold border-accent-gold-border',
  navy: 'bg-accent-navy-soft text-accent-navy border-accent-navy-border',
  success: 'bg-success-soft text-success border-success-border',
  warning: 'bg-warning-soft text-warning border-warning-border',
  danger: 'bg-danger-soft text-danger border-danger-border',
};

export function Badge({
  variant = 'neutral',
  dotColor,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border',
        'text-xs font-semibold leading-tight whitespace-nowrap shrink-0',
        variantClasses[variant],
        className,
      ].join(' ')}
      {...props}
    >
      {dotColor && (
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {children}
    </span>
  );
}
