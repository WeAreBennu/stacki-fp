// Admin dashboard: the submission queue by status (each count opens the
// filtered submission list), the newest submissions, account totals and
// system health. Navigation to the other admin pages lives in the header.

import { useCallback, useEffect, useState } from 'react';
import {
  loadDashboard,
  QUEUE_STATUSES,
  STATUS_LABELS,
  type DashboardData,
  type HealthStatus,
} from '@/lib/admin/dashboard';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import type { SubmissionStatus } from '@/lib/submissions/types';
import { cn } from '@/lib/utils';

const STATUS_TEXT: Record<SubmissionStatus, string> = {
  submitted: 'text-info',
  under_review: 'text-warning',
  approved: 'text-success',
  rejected: 'text-destructive',
  draft: 'text-muted-foreground',
};

const HEALTH: Record<HealthStatus, { label: string; dot: string }> = {
  healthy: { label: 'System healthy', dot: 'bg-success' },
  degraded: { label: 'System degraded', dot: 'bg-warning' },
  unhealthy: { label: 'System unhealthy', dot: 'bg-destructive' },
};

// YYYY-MM-DD reads the same everywhere QP's customers are.
const isoDate = (value: string | Date) => new Date(value).toLocaleDateString('en-CA');

const eyebrow = 'font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground';

export function StatusMark({ status }: { status: SubmissionStatus }) {
  return (
    <span className={cn('font-mono text-xs font-medium uppercase tracking-wider', STATUS_TEXT[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}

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
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground pb-4">
        <div>
          <p className={eyebrow}>Admin · {isoDate(new Date())}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Dashboard</h1>
        </div>
        {data && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <span aria-hidden="true" className={cn('size-2 rounded-full', HEALTH[data.health].dot)} />
            {HEALTH[data.health].label}
          </p>
        )}
      </header>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          <span className="text-destructive">{error}</span>
          <button
            type="button"
            onClick={load}
            className="rounded-sm border border-input bg-card px-3 py-1.5 font-medium hover:bg-muted"
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <p role="status" className="text-sm text-muted-foreground">Loading dashboard...</p>
      ) : (
        <>
          <section aria-labelledby="queue-heading" className="space-y-3">
            <h2 id="queue-heading" className={eyebrow}>Submission queue</h2>
            <ul className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-5">
              {QUEUE_STATUSES.map((status) => {
                const count = data.submissions.byStatus[status];
                const waiting = status === 'submitted' && count > 0;
                return (
                  <li key={status} className="bg-card last:col-span-2 sm:last:col-span-1">
                    <a
                      href={`/admin/submissions?status=${status}`}
                      className={cn(
                        'flex h-full flex-col gap-1 border-l-4 px-4 py-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
                        waiting ? 'border-primary' : 'border-transparent',
                      )}
                    >
                      <span className="font-mono text-3xl font-medium tabular-nums">{count}</span>
                      <StatusMark status={status} />
                      {waiting && <span className="text-xs text-muted-foreground">Waiting for review</span>}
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
                <a href="/admin/submissions" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  All submissions
                </a>
              </div>
              {data.recent.length === 0 ? (
                <p className="border-y border-border py-6 text-sm text-muted-foreground">No submissions yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-y border-foreground text-left text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        {['ID', 'Client', 'Document', 'Status', 'Received'].map((label) => (
                          <th key={label} scope="col" className={cn(eyebrow, 'px-3 py-2 font-normal first:pl-0')}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent.map((sub) => (
                        <tr key={sub.id} className="border-b border-border last:border-b-0">
                          <td className="py-2.5 pr-3 font-mono text-xs" title={sub.id}>{sub.id.slice(0, 8)}</td>
                          <td className="max-w-56 truncate px-3 py-2.5">{sub.user_email}</td>
                          <td className="px-3 py-2.5 font-mono text-xs">{formatDocumentReference(sub)}</td>
                          <td className="px-3 py-2.5"><StatusMark status={sub.status} /></td>
                          <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{isoDate(sub.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section aria-labelledby="totals-heading" className="space-y-3">
              <h2 id="totals-heading" className={cn(eyebrow, 'flex min-h-6 items-end')}>Totals</h2>
              <dl className="divide-y divide-border border-y border-foreground">
                {[
                  { label: 'Submissions', value: data.submissions.total, href: '/admin/submissions' },
                  { label: 'User accounts', value: data.users.total, href: '/admin/users' },
                  { label: 'Active accounts', value: data.users.active },
                  { label: 'Deactivated accounts', value: data.users.total - data.users.active },
                ].map(({ label, value, href }) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-sm">
                      {href ? <a href={href} className="underline-offset-4 hover:underline">{label}</a> : label}
                    </dt>
                    <dd className="font-mono text-lg tabular-nums">{value}</dd>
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
