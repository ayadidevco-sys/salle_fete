import { useTranslation } from 'react-i18next';

export type PrintLangMode = 'fr' | 'ar' | 'bi';

export interface PrintLanguageToggleProps {
  value: PrintLangMode;
  onChange: (mode: PrintLangMode) => void;
}

const MODES: PrintLangMode[] = ['fr', 'ar', 'bi'];

export function PrintLanguageToggle({ value, onChange }: PrintLanguageToggleProps) {
  const { t } = useTranslation('print');

  return (
    <div
      role="group"
      aria-label={t('modes.fr')}
      className="inline-flex items-center p-xs rounded-sm bg-muted border border-border-default no-print"
    >
      {MODES.map((mode) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            lang={mode === 'ar' ? 'ar' : mode === 'fr' ? 'fr' : undefined}
            dir={mode === 'ar' ? 'rtl' : undefined}
            onClick={() => onChange(mode)}
            className={[
              'px-2.5 py-1 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
              'transition-colors duration-150 ease-out motion-reduce:transition-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
              active
                ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.06)]'
                : 'text-text-secondary hover:text-text-primary',
            ].join(' ')}
          >
            {t(`modes.${mode}`)}
          </button>
        );
      })}
    </div>
  );
}
