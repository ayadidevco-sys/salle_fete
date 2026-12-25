import { forwardRef, type SelectHTMLAttributes } from 'react';
import { CaretDown } from '@phosphor-icons/react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

/**
 * Accessible Select with guaranteed `pe-9` clearance so labels never collide with the chevron
 * in either French (LTR) or Arabic (RTL).
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, placeholder, id, className = '', ...props },
  ref
) {
  const selectId = id ?? props.name;

  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label htmlFor={selectId} className="text-xs font-semibold text-text-secondary">
          {label}
          {props.required && (
            <span aria-hidden="true" className="text-danger ms-0.5">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative w-full">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={[
            'w-full min-h-10 appearance-none rounded-sm border bg-surface text-text-primary text-sm',
            'ps-3 pe-9 py-2 cursor-pointer',
            'transition-colors duration-150 ease-out motion-reduce:transition-none',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold',
            'disabled:bg-muted disabled:text-text-muted disabled:cursor-not-allowed',
            error ? 'border-danger focus-visible:ring-danger focus-visible:border-danger' : 'border-border-default',
            className,
          ].join(' ')}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <CaretDown
          size={16}
          weight="regular"
          aria-hidden="true"
          className="absolute end-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
        />
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
