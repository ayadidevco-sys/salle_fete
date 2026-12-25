import type { HTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MILLIMES_PER_TND } from '@/utils/currency';

export interface BiDiTextProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  mono?: boolean;
}

/**
 * Isolates phone numbers (+216 ...), contract/receipt refs (CTR-...), tax IDs (MF),
 * and numeric ratios so Arabic RTL layout never scrambles digits, signs, or punctuation.
 */
export function BiDiText({ children, mono = true, className = '', ...props }: BiDiTextProps) {
  const hasDisplayOverride = /(^|\s)(block|flex|inline-flex|grid|inline-grid|inline|hidden)(\s|$)/.test(
    className
  );
  return (
    <span
      dir="ltr"
      className={[
        hasDisplayOverride ? '' : 'inline-block',
        'tabular-nums whitespace-nowrap',
        mono ? 'font-mono' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </span>
  );
}

export interface MoneyAmountProps extends HTMLAttributes<HTMLSpanElement> {
  millimes: number;
  compact?: boolean;
  prefix?: string;
}

/**
 * BiDi-safe Tunisian currency renderer.
 * Keeps the numeric value isolated `dir="ltr"` while placing the currency unit (`TND` / `د.ت`)
 * in natural reading direction so Arabic always reads "48 500 د.ت" (never "د.ت 48 500").
 */
export function MoneyAmount({
  millimes,
  compact = false,
  prefix,
  className = '',
  ...props
}: MoneyAmountProps) {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === 'ar';
  const safeMillimes = Number.isFinite(millimes) ? millimes : 0;
  const formattedNumber = new Intl.NumberFormat('fr-TN', {
    style: 'decimal',
    minimumFractionDigits: compact ? 0 : 3,
    maximumFractionDigits: compact ? 0 : 3,
  })
    .format(safeMillimes / MILLIMES_PER_TND)
    .replace(/\u202F|\u00A0/g, ' ');

  const unit = isArabic ? 'د.ت' : 'TND';

  return (
    <span
      className={['inline-flex items-baseline gap-1 whitespace-nowrap shrink-0', className].join(' ')}
      {...props}
    >
      <span dir="ltr" className="font-mono tabular-nums inline-block">
        {prefix ?? ''}
        {formattedNumber}
      </span>
      <span className={isArabic ? 'font-arabic text-[0.82em]' : 'font-mono'}>{unit}</span>
    </span>
  );
}
