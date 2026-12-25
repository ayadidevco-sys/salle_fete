import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover border border-transparent shadow-[0_1px_2px_rgba(12,10,9,0.06)]',
  dark:
    'bg-primary text-on-primary hover:bg-text-secondary border border-transparent',
  secondary:
    'bg-surface text-text-primary border border-border-default hover:bg-muted',
  ghost:
    'bg-transparent text-text-secondary hover:bg-muted hover:text-text-primary border border-transparent',
  danger:
    'bg-danger text-on-danger hover:opacity-90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 py-1.5 text-xs gap-1.5 rounded-sm',
  md: 'min-h-10 px-4 py-2 text-sm gap-2 rounded-sm',
  lg: 'min-h-11 px-5 py-2.5 text-sm gap-2 rounded-sm',
  icon: 'min-h-10 min-w-10 p-2 rounded-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  startIcon,
  endIcon,
  className = '',
  disabled,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={[
        'inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 cursor-pointer',
        'transition-colors duration-150 ease-out motion-reduce:transition-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(' ')}
      {...props}
    >
      {isLoading ? (
        <ArrowsClockwise
          size={16}
          weight="regular"
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      ) : (
        startIcon
      )}
      {children}
      {!isLoading && endIcon}
    </button>
  );
}
