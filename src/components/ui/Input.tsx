import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  startIcon?: ReactNode;
  endSlot?: ReactNode;
  mono?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, startIcon, endSlot, mono = false, id, className = '', ...props },
  ref
) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-text-secondary">
          {label}
          {props.required && (
            <span aria-hidden="true" className="text-danger ms-0.5">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative w-full">
        {startIcon && (
          <span
            aria-hidden="true"
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none flex items-center"
          >
            {startIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && inputId ? `${inputId}-error` : hint && inputId ? `${inputId}-hint` : undefined}
          className={[
            'w-full min-h-10 rounded-sm border bg-surface text-text-primary text-sm',
            'placeholder:text-text-muted transition-colors duration-150 ease-out motion-reduce:transition-none',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold',
            'disabled:bg-muted disabled:text-text-muted disabled:cursor-not-allowed',
            error ? 'border-danger focus-visible:ring-danger focus-visible:border-danger' : 'border-border-default',
            startIcon ? 'ps-9' : 'ps-3',
            endSlot ? 'pe-10' : 'pe-3',
            mono ? 'font-mono tabular-nums' : '',
            className,
          ].join(' ')}
          {...props}
        />
        {endSlot && (
          <span className="absolute end-2 top-1/2 -translate-y-1/2 flex items-center">
            {endSlot}
          </span>
        )}
      </div>
      {error && (
        <p id={inputId ? `${inputId}-error` : undefined} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={inputId ? `${inputId}-hint` : undefined} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});
