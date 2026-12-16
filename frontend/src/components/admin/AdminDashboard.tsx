// Admin dashboard: the submission queue by status (each count opens the
// filtered submission list), the newest submissions, account totals and
// system health. Navigation to the other admin pages lives in the header.

import { useCallback, useEffect, useState } from 'react';
import { StatusMark } from '@/components/admin/StatusMark';
import { CircleAlert, Plus } from 'lucide-react';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { alertDestructive, emptyBlock, linkButton, mono, outlineButton, primaryButton, smallButton, table, td, th, tr } from './adminStyles';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { loadDashboard, QUEUE_STATUSES, type DashboardData, type HealthStatus } from '@/lib/admin/dashboard';
import { isoDate } from '@/lib/format/isoDate';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { cn } from '@/lib/utils';

const HEALTH: Record<HealthStatus, { label: string; dot: string }> = {
  healthy: { label: 'System healthy', dot: 'bg-success' },
  degraded: { label: 'System degraded', dot: 'bg-warning' },
  unhealthy: { label: 'System unhealthy', dot: 'bg-destructive' },
};

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await loadDashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the dashboard');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="space-y-10 px-4 py-8 sm:px-8">
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · {isoDate(new Date())}</p>
          <h1 className={pageTitle}>Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {data && (
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden="true" className={cn('size-2 rounded-full', HEALTH[data.health].dot)} />
              {HEALTH[data.health].label}
            </p>
          )}
          <a href="/forms" className={primaryButton}>
            <Plus aria-hidden="true" />
            New build sheet
          </a>
        </div>
      </header>

      {error ? (
        <div role="alert" className={cn(alertDestructive, 'items-center')}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
          <button
            type="button"
            onClick={load}
            className={cn(outlineButton, smallButton)}
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <PageSkeleton label="Loading dashboard..." kind="dashboard" />
      ) : (
        <>
          <section aria-labelledby="queue-heading" className="space-y-3">
            <h2 id="queue-heading" className={eyebrow}>Submission queue</h2>
            <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-5">
              {QUEUE_STATUSES.map((status) => {
                const count = data.submissions.byStatus[status];
                const waiting = status === 'submitted' && count > 0;
                return (
                  <li key={status} className="bg-card last:col-span-2 sm:last:col-span-1">
                    <a
                      href={`/admin/submissions?status=${status}`}
                      className={cn(
                        'flex h-full flex-col items-start gap-1 bg-card p-4 transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                        waiting && 'shadow-[inset_0_3px_0_var(--color-primary)]',
                      )}
                    >
                      <span className="font-mono text-3xl font-medium tabular-nums">{count}</span>
                      <StatusMark status={status} />
                      {waiting && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
                          <span
                            aria-hidden="true"
                            className="size-2.5 rotate-45 scale-[0.8] bg-highlight outline outline-1 outline-foreground"
                          />
                          Waiting for review
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid gap-10 lg:grid-cols-3">
            <section aria-labelledby="recent-heading" className="space-y-3 lg:col-span-2">
              <div className="flex min-h-6 items-end justify-between gap-4">
                <h2 id="recent-heading" className={eyebrow}>Latest submissions</h2>
                <a href="/admin/submissions" className={linkButton}>
                  All submissions
                </a>
              </div>
              {data.recent.length === 0 ? (
                <p className={cn(emptyBlock, 'py-6 text-sm')}>No submissions yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className={table}>
                    <thead>
                      <tr>
                        {['ID', 'Client', 'Document', 'Status', 'Received'].map((label) => (
                          <th key={label} scope="col" className={th}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent.map((sub) => (
                        <tr key={sub.id} className={tr}>
                          <td className={cn(td, mono)} title={sub.id}>{sub.id.slice(0, 8)}</td>
                          <td className={cn(td, 'max-w-56 truncate font-mono text-xs')}>{sub.user_email}</td>
                          <td className={cn(td, mono)}>{formatDocumentReference(sub)}</td>
                          <td className={td}><StatusMark status={sub.status} /></td>
                          <td className={cn(td, mono)}>{isoDate(sub.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section aria-labelledby="totals-heading" className="space-y-3">
              <h2 id="totals-heading" className={cn(eyebrow, 'flex min-h-6 items-end')}>Totals</h2>
              <dl className="divide-y divide-border border-y-2 border-border-strong">
                {[
                  { label: 'Submissions', value: data.submissions.total, href: '/admin/submissions' },
                  { label: 'User accounts', value: data.users.total, href: '/admin/users' },
                  { label: 'Active accounts', value: data.users.active },
                  { label: 'Deactivated accounts', value: data.users.total - data.users.active },
                ].map(({ label, value, href }) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-sm">
                      {href ? (
                        <a href={href} className="rounded-sm underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:decoration-current">
                          {label}
                        </a>
                      ) : (
                        label
                      )}
                    </dt>
                    <dd className="font-mono text-lg leading-7 tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
