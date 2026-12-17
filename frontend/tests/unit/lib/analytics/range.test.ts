import { describe, expect, it } from 'vitest';
import { analyticsRangeSchema, rangeStartIso } from '@/lib/analytics/range';

describe('analyticsRangeSchema', () => {
  it('defaults undefined to 30d and accepts valid ranges', () => {
    expect(analyticsRangeSchema.parse(undefined)).toBe('30d');
    for (const range of ['7d', '30d', '90d', 'all']) {
      expect(analyticsRangeSchema.parse(range)).toBe(range);
    }
  });

  it('rejects unsupported values', () => {
    expect(analyticsRangeSchema.safeParse('14d').success).toBe(false);
    expect(analyticsRangeSchema.safeParse('').success).toBe(false);
  });
});

describe('rangeStartIso', () => {
  const now = new Date('2026-12-17T12:00:00.000Z');

  it('returns null for all time', () => {
    expect(rangeStartIso('all', now)).toBeNull();
  });

  it('subtracts the exact day window', () => {
    expect(rangeStartIso('7d', now)).toBe('2026-12-10T12:00:00.000Z');
    expect(rangeStartIso('30d', now)).toBe('2026-11-17T12:00:00.000Z');
    expect(rangeStartIso('90d', now)).toBe('2026-09-18T12:00:00.000Z');
  });

  it('uses the current time when now is omitted', () => {
    const iso = rangeStartIso('7d');
    expect(iso).not.toBeNull();
    expect(Number.isFinite(Date.parse(iso!))).toBe(true);
  });
});
