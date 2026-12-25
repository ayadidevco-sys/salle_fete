import { describe, expect, it } from 'vitest';
import { sanitizeCsvCell } from './csv';

describe('sanitizeCsvCell', () => {
  it('neutralizes direct formula prefixes', () => {
    expect(sanitizeCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(sanitizeCsvCell('+cmd')).toBe('"\'+cmd"');
    expect(sanitizeCsvCell('-5')).toBe('"\'-5"');
    expect(sanitizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
  });

  it('neutralizes formula triggers preceded by whitespace, newlines, or control chars', () => {
    expect(sanitizeCsvCell(' =HYPERLINK("http://x")')).toBe('"\' =HYPERLINK(""http://x"")"');
    expect(sanitizeCsvCell('\n=1+1')).toBe('"\' =1+1"');
    expect(sanitizeCsvCell('\x01=1+1')).toBe('"\'\x01=1+1"');
    expect(sanitizeCsvCell('\tfoo')).toBe('"\'\tfoo"');
  });

  it('leaves normal French and Arabic values intact while escaping quotes', () => {
    expect(sanitizeCsvCell('Grande Salle "Impériale"')).toBe('"Grande Salle ""Impériale"""');
    expect(sanitizeCsvCell('قاعة الأفراح')).toBe('"قاعة الأفراح"');
    expect(sanitizeCsvCell(null)).toBe('""');
  });
});
