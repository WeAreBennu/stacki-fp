// Admin dashboard: the submission queue by status (each count opens the
// filtered submission list), the newest submissions, account totals and
// system health. Navigation to the other admin pages lives in the header.

import { useCallback, useEffect, useState } from 'react';
import { StatusMark } from '@/components/admin/StatusMark';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Eyebrow } from '@/components/ui/eyebrow';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
      <PageHeader eyebrow={`Admin · ${isoDate(new Date())}`} title="Dashboard">
        {data && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <span aria-hidden="true" className={cn('size-2 rounded-full', HEALTH[data.health].dot)} />
            {HEALTH[data.health].label}
          </p>
        )}
      </PageHeader>

      {error ? (
        <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
          <AlertDescription>{error}</AlertDescription>
          <Button variant="outline" size="sm" onClick={load}>Try again</Button>
        </Alert>
      ) : !data ? (
        <p role="status" className="text-sm text-muted-foreground">Loading dashboard...</p>
      ) : (
        <>
          <section aria-labelledby="queue-heading" className="space-y-3">
            <Eyebrow as="h2" id="queue-heading">Submission queue</Eyebrow>
            <Card className="overflow-hidden">
              <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-5">
                {QUEUE_STATUSES.map((status) => {
                  const count = data.submissions.byStatus[status];
                  const waiting = status === 'submitted' && count > 0;
                  return (
                    <li key={status} className="bg-card last:col-span-2 sm:last:col-span-1">
                      <a
                        href={`/admin/submissions?status=${status}`}
                        className={cn(
                          'flex h-full flex-col gap-1 border-l-4 px-4 py-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50',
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
            </Card>
          </section>

          <div className="grid gap-10 lg:grid-cols-3">
            <section aria-labelledby="recent-heading" className="space-y-3 lg:col-span-2">
              <div className="flex min-h-6 items-end justify-between gap-4">
                <Eyebrow as="h2" id="recent-heading">Latest submissions</Eyebrow>
                <a href="/admin/submissions" className={cn(buttonVariants({ variant: 'link', size: 'sm' }), 'h-auto p-0')}>
                  All submissions
                </a>
              </div>
              {data.recent.length === 0 ? (
                <p className="border-y border-border py-6 text-sm text-muted-foreground">No submissions yet.</p>
              ) : (
                <Table className="border-y border-foreground">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {['ID', 'Client', 'Document', 'Status', 'Received'].map((label) => (
                        <TableHead key={label} scope="col" className="first:pl-0">{label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recent.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="pl-0 font-mono text-xs" title={sub.id}>{sub.id.slice(0, 8)}</TableCell>
                        <TableCell className="max-w-56 truncate">{sub.user_email}</TableCell>
                        <TableCell className="font-mono text-xs">{formatDocumentReference(sub)}</TableCell>
                        <TableCell><StatusMark status={sub.status} /></TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{isoDate(sub.created_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>

            <section aria-labelledby="totals-heading" className="space-y-3">
              <Eyebrow as="h2" id="totals-heading" className="flex min-h-6 items-end">Totals</Eyebrow>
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
