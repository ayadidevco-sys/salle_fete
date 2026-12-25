import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const LOCALES_ROOT = path.resolve(__dirname, 'locales');
const FR_DIR = path.join(LOCALES_ROOT, 'fr');
const AR_DIR = path.join(LOCALES_ROOT, 'ar');

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('i18n FR/AR key parity', () => {
  it('has identical namespace files in fr/ and ar/', () => {
    const frFiles = fs.readdirSync(FR_DIR).filter((f) => f.endsWith('.json')).sort();
    const arFiles = fs.readdirSync(AR_DIR).filter((f) => f.endsWith('.json')).sort();
    expect(frFiles.length).toBeGreaterThan(0);
    expect(arFiles).toEqual(frFiles);
  });

  it('has 100% matching nested translation keys across every FR and AR namespace', () => {
    const frFiles = fs.readdirSync(FR_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const file of frFiles) {
      const frJson = JSON.parse(fs.readFileSync(path.join(FR_DIR, file), 'utf8')) as Record<string, unknown>;
      const arJson = JSON.parse(fs.readFileSync(path.join(AR_DIR, file), 'utf8')) as Record<string, unknown>;
      expect(flattenKeys(arJson), `Key mismatch in ${file}`).toEqual(flattenKeys(frJson));
    }
  });
});
