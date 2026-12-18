import { describe, expect, it } from 'vitest';
import { formatDuration } from '@/lib/analytics/formatDuration';

describe('formatDuration', () => {
  it('returns Not yet tracked for null', () => {
    expect(formatDuration(null)).toBe('Not yet tracked');
  });

  it('formats seconds, minutes, hours, and days cleanly', () => {
    expect(formatDuration(-5)).toBe('0s');
    expect(formatDuration(42)).toBe('42s');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(750)).toBe('13m');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(8100)).toBe('2h 15m');
    expect(formatDuration(86400)).toBe('1d');
    expect(formatDuration(100800)).toBe('1d 4h');
  });
});
