import { z } from 'zod';
import { ANALYTICS_RANGES, type AnalyticsRange } from './types';

export const analyticsRangeSchema = z.enum(ANALYTICS_RANGES).default('30d');

export const RANGE_LABELS: Record<AnalyticsRange, string> = {
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
  all: 'All time',
};

const RANGE_DAYS: Record<Exclude<AnalyticsRange, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function rangeStartIso(range: AnalyticsRange, now: Date = new Date()): string | null {
  if (range === 'all') return null;
  return new Date(now.getTime() - RANGE_DAYS[range] * DAY_MS).toISOString();
}
