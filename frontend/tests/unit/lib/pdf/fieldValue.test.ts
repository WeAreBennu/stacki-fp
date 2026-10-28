import { describe, it, expect } from 'vitest';
import { stringifyFieldValue } from '@/lib/pdf/fieldValue';

describe('stringifyFieldValue', () => {
  it('prints Yes/No for booleans', () => {
    expect(stringifyFieldValue(true)).toBe('Yes');
    expect(stringifyFieldValue(false)).toBe('No');
  });

  it('joins arrays with a comma', () => {
    expect(stringifyFieldValue(['Gel-Pak', 'Tape'])).toBe('Gel-Pak, Tape');
  });

  it('stringifies numbers and strings as-is', () => {
    expect(stringifyFieldValue(42)).toBe('42');
    expect(stringifyFieldValue('Ada')).toBe('Ada');
  });
});
