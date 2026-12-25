import { describe, expect, it } from 'vitest';
import {
  formatMillimes,
  millimesToTnd,
  parseTndInputToMillimes,
  tndToMillimes,
} from './currency';

describe('currency (integer millimes)', () => {
  it('converts TND to integer millimes without float drift', () => {
    expect(tndToMillimes(5000)).toBe(5000000);
    expect(tndToMillimes(0.1 + 0.2)).toBe(300);
    expect(tndToMillimes(1250.75)).toBe(1250750);
    expect(tndToMillimes(Number.NaN)).toBe(0);
  });

  it('converts millimes back to dinars', () => {
    expect(millimesToTnd(5000000)).toBe(5000);
    expect(millimesToTnd(1250)).toBe(1.25);
  });

  it('parses localized decimal inputs safely', () => {
    expect(parseTndInputToMillimes('5 000,500')).toBe(5000500);
    expect(parseTndInputToMillimes('125.25')).toBe(125250);
    expect(parseTndInputToMillimes('')).toBe(0);
    expect(parseTndInputToMillimes('-50')).toBe(0);
  });

  it('formats French TND and Arabic د.ت with Western digits and consistent Tunisian separators', () => {
    expect(formatMillimes(5000000, 'fr')).toBe('5 000,000 TND');
    expect(formatMillimes(5000000, 'fr', { compact: true })).toBe('5 000 TND');

    const arFull = formatMillimes(2500500, 'ar');
    expect(arFull).toBe('2 500,500 د.ت');
    // Ensure Western Arabic digits 0-9 are used (not Eastern ٠١٢٣٤٥٦٧٨٩)
    expect(arFull).not.toMatch(/[٠-٩]/);
  });
});
