import { describe, expect, it } from 'vitest';
import { isoDate, isoDateTime } from '@/lib/format/isoDate';

describe('isoDate', () => {
  it('prints a local date as YYYY-MM-DD', () => {
    expect(isoDate(new Date(2026, 9, 2, 9, 5))).toBe('2026-10-02');
  });

  it('adds a 24-hour local time for isoDateTime', () => {
    expect(isoDateTime(new Date(2026, 9, 2, 17, 5))).toBe('2026-10-02 17:05');
  });

  it('accepts ISO strings', () => {
    const value = new Date(2026, 0, 31, 8, 0).toISOString();
    expect(isoDateTime(value)).toBe('2026-01-31 08:00');
  });
});
