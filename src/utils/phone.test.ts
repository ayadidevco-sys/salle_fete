import { describe, expect, it } from 'vitest';
import { formatTunisianPhone } from './phone';

describe('formatTunisianPhone', () => {
  it('formats raw 8-digit numbers without spaces', () => {
    expect(formatTunisianPhone('27422459')).toBe('+216 27 422 459');
  });

  it('formats progressive typing cleanly', () => {
    expect(formatTunisianPhone('2')).toBe('+216 2');
    expect(formatTunisianPhone('27')).toBe('+216 27');
    expect(formatTunisianPhone('274')).toBe('+216 27 4');
    expect(formatTunisianPhone('27422')).toBe('+216 27 422');
    expect(formatTunisianPhone('274224')).toBe('+216 27 422 4');
    expect(formatTunisianPhone('27422459')).toBe('+216 27 422 459');
  });

  it('normalizes existing +216 or 00216 prefixes and spaces', () => {
    expect(formatTunisianPhone('+21627422459')).toBe('+216 27 422 459');
    expect(formatTunisianPhone('+216 27 422 459')).toBe('+216 27 422 459');
    expect(formatTunisianPhone('0021627422459')).toBe('+216 27 422 459');
  });

  it('caps at 8 local digits and allows clearing', () => {
    expect(formatTunisianPhone('2742245999')).toBe('+216 27 422 459');
    expect(formatTunisianPhone('')).toBe('');
    expect(formatTunisianPhone('+216')).toBe('');
    expect(formatTunisianPhone('+216 ')).toBe('');
  });
});
