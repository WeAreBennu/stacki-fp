import { useCallback, useEffect, useRef, useState } from 'react';
import { chip, pageMain } from '@/components/admin/adminStyles';
import { ListFetchError } from '@/components/admin/ListFetchError';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { fetchAnalytics } from '@/lib/analytics/fetchAnalytics';
import { RANGE_LABELS } from '@/lib/analytics/range';
import { ANALYTICS_RANGES, type AnalyticsData, type AnalyticsRange } from '@/lib/analytics/types';
import { isoDate } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';
import { AnalyticsSummaryCards } from './AnalyticsSummaryCards';
import { CustomerSubmissionsSection } from './CustomerSubmissionsSection';
import { ValidationErrorsSection } from './ValidationErrorsSection';

export function AnalyticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (selected: AnalyticsRange) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAnalytics(selected);
      if (id !== requestId.current) return;
      setData(result);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(range);
  }, [load, range]);

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · {isoDate(new Date())}</p>
          <h1 className={pageTitle}>Analytics</h1>
        </div>
        <div role="group" aria-label="Date range" className="flex flex-wrap items-center gap-2">
          {ANALYTICS_RANGES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
              className={cn(chip, 'min-h-11 px-3')}
            >
              {RANGE_LABELS[value]}
            </button>
          ))}
        </div>
      </header>

      {error && <ListFetchError message={error} onRetry={() => void load(range)} />}

      {loading && !data ? (
        <PageSkeleton label="Loading analytics..." kind="dashboard" />
      ) : data ? (
        <div className={cn('space-y-10', loading && 'opacity-60 transition-opacity')} aria-busy={loading}>
          {loading && (
            <p role="status" className="sr-only">
              Updating analytics...
            </p>
          )}
          <AnalyticsSummaryCards summary={data.summary} />
          <ValidationErrorsSection topErrors={data.topErrors} fieldErrors={data.fieldErrors} />
          <CustomerSubmissionsSection customers={data.topCustomers} />
        </div>
      ) : null}
    </main>
  );
}
