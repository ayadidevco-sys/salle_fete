import { describe, expect, it } from 'vitest';
import type { RateTier, TimeSlot } from '@/types/database';
import { calculateHallPrice, isDateInSeason } from './pricing';

const sampleRateCards: Array<{ tier: RateTier; timeSlot: TimeSlot; priceMillimes: number }> = [
  { tier: 'NORMAL', timeSlot: 'DAY', priceMillimes: 3800000 },
  { tier: 'NORMAL', timeSlot: 'NIGHT', priceMillimes: 4900000 },
  { tier: 'NORMAL', timeSlot: 'FULL_DAY', priceMillimes: 6800000 },
  { tier: 'WEEKEND', timeSlot: 'DAY', priceMillimes: 4500000 },
  { tier: 'WEEKEND', timeSlot: 'NIGHT', priceMillimes: 5800000 },
  { tier: 'WEEKEND', timeSlot: 'FULL_DAY', priceMillimes: 7900000 },
  { tier: 'HIGH_SEASON', timeSlot: 'DAY', priceMillimes: 4900000 },
  { tier: 'HIGH_SEASON', timeSlot: 'NIGHT', priceMillimes: 6500000 },
  { tier: 'HIGH_SEASON', timeSlot: 'FULL_DAY', priceMillimes: 8900000 },
  { tier: 'HOLIDAY', timeSlot: 'DAY', priceMillimes: 5200000 },
  { tier: 'HOLIDAY', timeSlot: 'NIGHT', priceMillimes: 6900000 },
  { tier: 'HOLIDAY', timeSlot: 'FULL_DAY', priceMillimes: 9400000 },
];

const summerSeason = {
  name: 'Haute Saison Estivale',
  nameAr: 'موسم الذروة الصيفي',
  startMonth: 6,
  startDay: 1,
  endMonth: 8,
  endDay: 31,
  isActive: true,
};

const holidays = [
  { name: 'Fête de la République', nameAr: 'عيد الجمهورية', monthDay: '07-25', isRecurring: true },
  { name: 'Aïd El Idha', nameAr: 'عيد الأضحى', holidayDate: '2026-05-27', isRecurring: false },
];

describe('isDateInSeason', () => {
  it('handles single-month season windows accurately (regression fix for v1 bug)', () => {
    const singleMonth = {
      startMonth: 7,
      startDay: 10,
      endMonth: 7,
      endDay: 25,
      isActive: true,
    };
    expect(isDateInSeason(7, 9, singleMonth)).toBe(false);
    expect(isDateInSeason(7, 10, singleMonth)).toBe(true);
    expect(isDateInSeason(7, 18, singleMonth)).toBe(true);
    expect(isDateInSeason(7, 25, singleMonth)).toBe(true);
    expect(isDateInSeason(7, 26, singleMonth)).toBe(false);
  });

  it('handles cross-year season windows', () => {
    const winter = { startMonth: 12, startDay: 15, endMonth: 1, endDay: 10, isActive: true };
    expect(isDateInSeason(12, 14, winter)).toBe(false);
    expect(isDateInSeason(12, 20, winter)).toBe(true);
    expect(isDateInSeason(1, 5, winter)).toBe(true);
    expect(isDateInSeason(1, 11, winter)).toBe(false);
  });

  it('ignores inactive seasons', () => {
    expect(isDateInSeason(7, 15, { ...summerSeason, isActive: false })).toBe(false);
  });
});

describe('calculateHallPrice', () => {
  it('applies priority HOLIDAY > HIGH_SEASON > WEEKEND > NORMAL', () => {
    // 2026-07-25 is Saturday (Weekend) + Summer (High Season) + Republic Day (Holiday)
    const holidayResult = calculateHallPrice({
      rateCards: sampleRateCards,
      eventDate: '2026-07-25',
      timeSlot: 'FULL_DAY',
      seasons: [summerSeason],
      holidays,
    });
    expect(holidayResult.appliedTier).toBe('HOLIDAY');
    expect(holidayResult.basePriceMillimes).toBe(9400000);
    expect(holidayResult.isHoliday).toBe(true);
    expect(holidayResult.isHighSeason).toBe(true);
    expect(holidayResult.isWeekend).toBe(true);
    expect(holidayResult.matchedHolidayName?.fr).toBe('Fête de la République');
  });

  it('matches Hijri specific-date holiday', () => {
    const hijri = calculateHallPrice({
      rateCards: sampleRateCards,
      eventDate: '2026-05-27',
      timeSlot: 'NIGHT',
      seasons: [summerSeason],
      holidays,
    });
    expect(hijri.appliedTier).toBe('HOLIDAY');
    expect(hijri.basePriceMillimes).toBe(6900000);
  });

  it('applies HIGH_SEASON over WEEKEND on non-holiday summer weekend', () => {
    const res = calculateHallPrice({
      rateCards: sampleRateCards,
      eventDate: '2026-07-18', // Saturday
      timeSlot: 'NIGHT',
      seasons: [summerSeason],
      holidays,
    });
    expect(res.appliedTier).toBe('HIGH_SEASON');
    expect(res.basePriceMillimes).toBe(6500000);
  });

  it('applies WEEKEND for Friday DAY explicit rate card', () => {
    const res = calculateHallPrice({
      rateCards: sampleRateCards,
      eventDate: '2026-09-18', // Friday outside summer
      timeSlot: 'DAY',
      seasons: [summerSeason],
      holidays,
    });
    expect(res.appliedTier).toBe('WEEKEND');
    expect(res.basePriceMillimes).toBe(4500000);
    expect(res.dayOfWeek).toBe(5);
  });

  it('applies NORMAL weekday rate outside high season', () => {
    const res = calculateHallPrice({
      rateCards: sampleRateCards,
      eventDate: '2026-09-16', // Wednesday
      timeSlot: 'FULL_DAY',
      seasons: [summerSeason],
      holidays,
    });
    expect(res.appliedTier).toBe('NORMAL');
    expect(res.basePriceMillimes).toBe(6800000);
  });
});
