import { useEffect, useRef, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerBadge?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  footer?: ReactNode;
  children: ReactNode;
}

const sizeClasses: Record<NonNullable<DrawerProps['size']>, string> = {
  md: 'sm:max-w-[36rem]',
  lg: 'sm:max-w-[720px]',
  xl: 'sm:max-w-[68rem]',
};

/**
 * End-Side Slide-Over Drawer (right in FR LTR / left in AR RTL) on Desktop,
 * adapting cleanly to a Bottom Sheet on Mobile.
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  headerBadge,
  size = 'lg',
  footer,
  children,
}: DrawerProps) {
  const { t } = useTranslation('common');
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Dimmed Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-text-primary/45 transition-opacity duration-200 ease-out motion-reduce:transition-none"
      />

      {/* End Slide-Over (Desktop) / Bottom Sheet (Mobile) */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={[
          'relative z-10 w-full bg-surface border-border-default shadow-xl',
          'rounded-t-lg sm:rounded-none border-t sm:border-t-0 sm:border-s',
          'max-h-[92vh] sm:max-h-screen sm:h-screen flex flex-col overflow-hidden',
          'focus:outline-none',
          sizeClasses[size],
        ].join(' ')}
      >
        {/* Mobile bottom-sheet handle */}
        <div aria-hidden="true" className="sm:hidden flex justify-center pt-2 pb-1">
          <span className="w-10 h-1 rounded-full bg-border-default" />
        </div>

        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-md px-lg py-md border-b border-border-subtle bg-surface shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-sm">
              <h2 className="text-base font-semibold text-text-primary">{title}</h2>
              {headerBadge}
            </div>
            {subtitle && <p className="text-xs text-text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actions.close')}
            className="min-h-10 min-w-10 -me-2 -mt-1 inline-flex items-center justify-center rounded-sm text-text-muted hover:bg-muted hover:text-text-primary cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
          >
            <X size={18} weight="regular" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-lg py-md">{children}</div>

        {/* Sticky Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-sm px-lg py-md bg-muted border-t border-border-subtle shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
