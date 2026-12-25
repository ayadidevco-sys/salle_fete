import type { AppLang } from '@/types/database';

export const MILLIMES_PER_TND = 1000;

/**
 * Converts a Tunisian Dinar amount (e.g. 5000 or 125.5) into exact integer millimes (5000000, 125500).
 */
export function tndToMillimes(dinarAmount: number): number {
  if (!Number.isFinite(dinarAmount)) return 0;
  return Math.round(dinarAmount * MILLIMES_PER_TND);
}

/**
 * Converts integer millimes back to a numeric Dinar value for form inputs.
 */
export function millimesToTnd(millimes: number): number {
  if (!Number.isFinite(millimes)) return 0;
  return millimes / MILLIMES_PER_TND;
}

/**
 * Parses a localized user input string (accepting ',' or '.' decimal separator and spaces) into integer millimes.
 */
export function parseTndInputToMillimes(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.').trim();
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * MILLIMES_PER_TND);
}

/**
 * Formats integer millimes into Tunisian currency using Western digits (0-9) in both FR and AR.
 * Example FR: "5 000,000 TND" (or compact: "5 000 TND")
 * Example AR: "5 000,000 د.ت" (or compact: "5 000 د.ت")
 */
export function formatMillimes(
  millimes: number,
  lang: AppLang,
  options?: { compact?: boolean }
): string {
  const safeMillimes = Number.isFinite(millimes) ? millimes : 0;
  const compact = options?.compact ?? false;
  const dinars = safeMillimes / MILLIMES_PER_TND;

  // Use consistent Tunisian thousands-space / comma-decimal formatting in both FR and AR
  // (avoids dot-vs-comma ambiguity from differing ICU builds for ar-TN)
  const formattedNumber = new Intl.NumberFormat('fr-TN', {
    style: 'decimal',
    minimumFractionDigits: compact ? 0 : 3,
    maximumFractionDigits: compact ? 0 : 3,
  })
    .format(dinars)
    // Normalize narrow non-breaking spaces for predictable display and tests
    .replace(/\u202F|\u00A0/g, ' ');

  const unit = lang === 'ar' ? 'د.ت' : 'TND';
  return `${formattedNumber} ${unit}`;
}
