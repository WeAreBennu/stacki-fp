import { authFetch } from '@/lib/db/authFetch';
import type { AnalyticsData, AnalyticsRange } from './types';

export async function fetchAnalytics(range: AnalyticsRange): Promise<AnalyticsData> {
  const response = await authFetch(`/api/admin/analytics?range=${encodeURIComponent(range)}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = typeof body?.error === 'string' ? body.error : 'Failed to load analytics';
    throw new Error(message);
  }
  return response.json();
}
