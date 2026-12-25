import type { RateTier, TimeSlot } from '@/types/database';

export interface PriceCalculationInput {
  rateCards: Array<{ tier: RateTier; timeSlot: TimeSlot; priceMillimes: number }>;
  eventDate: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  seasons: Array<{
    name: string;
    nameAr?: string | null;
    startMonth: number;
    startDay: number;
    endMonth: number;
    endDay: number;
    isActive: boolean;
  }>;
  holidays: Array<{
    name: string;
    nameAr?: string | null;
    holidayDate?: string | null; // YYYY-MM-DD
    monthDay?: string | null; // MM-DD
    isRecurring: boolean;
  }>;
}

export interface PriceCalculationResult {
  appliedTier: RateTier;
  basePriceMillimes: number;
  isHoliday: boolean;
  isHighSeason: boolean;
  isWeekend: boolean;
  matchedHolidayName?: { fr: string; ar?: string | null };
  matchedSeasonName?: { fr: string; ar?: string | null };
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
}

/**
 * Checks whether (month, day) falls inclusively within a season window.
 * Properly handles single-month windows (startMonth === endMonth),
 * standard multi-month windows (startMonth < endMonth),
 * and cross-year windows (startMonth > endMonth, e.g., Dec 15 -> Jan 10).
 */
export function isDateInSeason(
  month: number,
  day: number,
  season: Pick<
    PriceCalculationInput['seasons'][number],
    'startMonth' | 'startDay' | 'endMonth' | 'endDay' | 'isActive'
  >
): boolean {
  if (!season.isActive) return false;
  const { startMonth, startDay, endMonth, endDay } = season;

  if (startMonth === endMonth) {
    return month === startMonth && day >= startDay && day <= endDay;
  }

  if (startMonth < endMonth) {
    if (month > startMonth && month < endMonth) return true;
    if (month === startMonth && day >= startDay) return true;
    if (month === endMonth && day <= endDay) return true;
    return false;
  }

  // Cross-year range (e.g., Nov 15 -> Feb 10)
  if (month > startMonth || month < endMonth) return true;
  if (month === startMonth && day >= startDay) return true;
  if (month === endMonth && day <= endDay) return true;
  return false;
}

/**
 * Pure pricing engine matching contracts/ui-and-i18n-contracts.md.
 * Priority: HOLIDAY > HIGH_SEASON > WEEKEND (Fri/Sat) > NORMAL.
 * Performs direct lookup on the explicit 4x3 rate card (no hidden multipliers).
 */
export function calculateHallPrice(input: PriceCalculationInput): PriceCalculationResult {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.eventDate);
  if (!match) {
    const fallbackCard = input.rateCards.find(
      (c) => c.tier === 'NORMAL' && c.timeSlot === input.timeSlot
    );
    return {
      appliedTier: 'NORMAL',
      basePriceMillimes: fallbackCard?.priceMillimes ?? 0,
      isHoliday: false,
      isHighSeason: false,
      isWeekend: false,
      dayOfWeek: 0,
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const monthDay = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = dateObj.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat

  const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;

  const matchedHoliday = input.holidays.find((h) => {
    if (h.isRecurring) {
      return h.monthDay === monthDay;
    }
    return h.holidayDate === input.eventDate;
  });

  const matchedSeason = input.seasons.find((s) => isDateInSeason(month, day, s));

  const isHoliday = Boolean(matchedHoliday);
  const isHighSeason = Boolean(matchedSeason);

  let appliedTier: RateTier = 'NORMAL';
  if (isHoliday) {
    appliedTier = 'HOLIDAY';
  } else if (isHighSeason) {
    appliedTier = 'HIGH_SEASON';
  } else if (isWeekend) {
    appliedTier = 'WEEKEND';
  }

  const exactCard = input.rateCards.find(
    (c) => c.tier === appliedTier && c.timeSlot === input.timeSlot
  );
  const normalFallback = input.rateCards.find(
    (c) => c.tier === 'NORMAL' && c.timeSlot === input.timeSlot
  );

  return {
    appliedTier,
    basePriceMillimes: exactCard?.priceMillimes ?? normalFallback?.priceMillimes ?? 0,
    isHoliday,
    isHighSeason,
    isWeekend,
    matchedHolidayName: matchedHoliday
      ? { fr: matchedHoliday.name, ar: matchedHoliday.nameAr }
      : undefined,
    matchedSeasonName: matchedSeason
      ? { fr: matchedSeason.name, ar: matchedSeason.nameAr }
      : undefined,
    dayOfWeek,
  };
}
