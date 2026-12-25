import type { AppLang } from '@/types/database';

/**
 * Resolves a bilingual catalog field (e.g., hall name, amenity, holiday, venue name),
 * gracefully falling back to the primary French string when Arabic is empty.
 */
export function getLocalizedField(
  frValue: string | null | undefined,
  arValue: string | null | undefined,
  lang: AppLang
): string {
  if (lang === 'ar' && arValue && arValue.trim().length > 0) {
    return arValue.trim();
  }
  return (frValue ?? '').trim();
}

const FRENCH_MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
] as const;

// Standard Tunisian Arabic Gregorian month names (matching Stitch RTL design)
const TUNISIAN_ARABIC_MONTHS = [
  'جانفي',
  'فيفري',
  'مارس',
  'أفريل',
  'ماي',
  'جوان',
  'جويلية',
  'أوت',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

const FRENCH_WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const;
const ARABIC_WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;

export function getMonthLabel(monthIndex1Based: number, lang: AppLang): string {
  const idx = Math.max(0, Math.min(11, monthIndex1Based - 1));
  return lang === 'ar' ? (TUNISIAN_ARABIC_MONTHS[idx] ?? '') : (FRENCH_MONTHS[idx] ?? '');
}

export function formatMonthYear(year: number, monthIndex1Based: number, lang: AppLang): string {
  return `${getMonthLabel(monthIndex1Based, lang)} ${year}`;
}

/**
 * Formats an ISO YYYY-MM-DD date with Western Arabic digits (0-9) and Tunisian month names.
 */
export function formatDateLocalized(
  isoDate: string,
  lang: AppLang,
  options?: { weekday?: boolean; short?: boolean }
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (options?.short) {
    return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  }

  const monthName = getMonthLabel(month, lang);
  if (options?.weekday) {
    const dt = new Date(Date.UTC(year, month - 1, day));
    const weekdayName =
      lang === 'ar'
        ? (ARABIC_WEEKDAYS[dt.getUTCDay()] ?? '')
        : (FRENCH_WEEKDAYS[dt.getUTCDay()] ?? '');
    return `${weekdayName} ${day} ${monthName} ${year}`;
  }

  return `${day} ${monthName} ${year}`;
}
