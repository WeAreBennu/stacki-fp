// Audit log (/admin/audit): every recorded change, filtered by date, action
// and resource, on the ruled QP page. View details opens the field diff.
// Part of Issue #16 - Create Audit Log Viewer

import { useState, useEffect, useRef } from 'react';
import { ListFetchError } from './ListFetchError';
import { MarkDot, markClass } from './StatusMark';
import {
  cellSub,
  chip,
  dialogHeader,
  dialogTitle,
  emptyBlock,
  mono,
  outlineButton,
  pageFacts,
  pageMain,
  pagerCount,
  pagerPage,
  smallButton,
  table,
  td,
  th,
  tr,
} from './adminStyles';
import { ArrowLeft, ArrowRight, Download } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow, fieldClass, pageHeader, pageTitle } from '@/components/ui/traveler';
import { isoDateTime } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';
import type { AuditLogWithUser, AuditAction, ResourceType } from '@/lib/audit/types';
import { calculateDiff } from '@/lib/audit/diffCalculator';
import { authFetch } from '@/lib/db/authFetch';

interface AuditListResponse {
  logs: AuditLogWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLogWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const latestRequest = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<AuditAction[]>([]);
  const [resourceFilter, setResourceFilter] = useState<ResourceType[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewingLog, setViewingLog] = useState<AuditLogWithUser | null>(null);

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter, resourceFilter, dateFrom, dateTo]);

  const fetchLogs = async () => {
    // Filters can change faster than responses arrive; only the latest wins
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
      });

      if (actionFilter.length > 0) {
        params.append('action', actionFilter.join(','));
      }

      if (resourceFilter.length > 0) {
        params.append('resource_type', resourceFilter.join(','));
      }

      if (dateFrom) {
        params.append('date_from', new Date(dateFrom).toISOString());
      }

      if (dateTo) {
        params.append('date_to', new Date(dateTo).toISOString());
      }

      const response = await authFetch(`/api/audit?${params}`);
      if (!response.ok) throw new Error('Failed to fetch audit logs');

      const data: AuditListResponse = await response.json();
      if (requestId !== latestRequest.current) return;
      setError(null);
      setLogs(data.logs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load audit logs');
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setHasLoaded(true);
      }
    }
  };

  const handleActionToggle = (action: AuditAction) => {
    setActionFilter(prev =>
      prev.includes(action)
        ? prev.filter(a => a !== action)
        : [...prev, action]
    );
    setPage(1);
  };

  const handleResourceToggle = (resource: ResourceType) => {
    setResourceFilter(prev =>
      prev.includes(resource)
        ? prev.filter(r => r !== resource)
        : [...prev, resource]
    );
    setPage(1);
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'User', 'Action', 'Resource Type', 'Resource ID', 'Created At'];
    const rows = logs.map(log => [
      log.id,
      log.user_email || 'System',
      log.action,
      log.resource_type,
      log.resource_id || '',
      log.created_at,
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit-log-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Actions read as status marks: Insert success, Update info, Delete
  // danger, View muted (a read, not a change).
  const getActionColor = (action: AuditAction) => {
    switch (action) {
      case 'INSERT':
        return 'text-success';
      case 'UPDATE':
        return 'text-info';
      case 'DELETE':
        return 'text-destructive';
      case 'VIEW':
      default:
        return 'text-muted-foreground';
    }
  };

  const actionMark = (action: AuditAction) => (
    <span className={cn(markClass, getActionColor(action))}>
      <MarkDot />
      {action}
    </span>
  );

  // Full-page loader only on first load; refetches keep the filters mounted
  if (loading && !hasLoaded) {
    return (
      <main className={pageMain}>
        <p role="status" className="text-sm text-muted-foreground">Loading audit logs...</p>
      </main>
    );
  }


  const diffs = viewingLog ? calculateDiff(viewingLog.old_data, viewingLog.new_data) : [];

  const renderValue = (value: unknown) =>
    value === null ? (
      <span className="italic text-muted-foreground">null</span>
    ) : typeof value === 'object' ? (
      <pre className="font-mono text-xs whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>
    ) : (
      String(value)
    );

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Audit log</p>
          <h1 className={pageTitle}>Audit log</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <p className={pageFacts}>
            {total} total entr{total !== 1 ? 'ies' : 'y'}
          </p>
          <button type="button" onClick={handleExportCSV} className={outlineButton}>
            <Download aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      <section aria-label="Filters" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_200px]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="date-from" className={eyebrow}>From</label>
            <input
              id="date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className={cn(fieldClass, 'w-full font-mono')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="date-to" className={eyebrow}>To</label>
            <input
              id="date-to"
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className={cn(fieldClass, 'w-full font-mono')}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className={cn(eyebrow, 'mb-1.5 w-full')}>Action</legend>
            {(['INSERT', 'UPDATE', 'DELETE', 'VIEW'] as AuditAction[]).map(action => (
              <button
                key={action}
                type="button"
                aria-pressed={actionFilter.includes(action)}
                onClick={() => handleActionToggle(action)}
                className={chip}
              >
                {action}
              </button>
            ))}
          </fieldset>

          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className={cn(eyebrow, 'mb-1.5 w-full')}>Resource</legend>
            {(['user', 'submission', 'form', 'profile', 'permission'] as ResourceType[]).map(resource => (
              <button
                key={resource}
                type="button"
                aria-pressed={resourceFilter.includes(resource)}
                onClick={() => handleResourceToggle(resource)}
                className={chip}
              >
                {resource}
              </button>
            ))}
          </fieldset>
        </div>
      </section>

      {error && <ListFetchError message={error} onRetry={fetchLogs} />}

      <div aria-busy={loading} className={cn('transition-opacity', loading && 'opacity-60')}>
      {logs.length === 0 ? (
        <p className={emptyBlock}>No audit logs found</p>
      ) : (
        // relative: keeps the sr-only header text inside the scroll box on phones.
        <div className="relative overflow-x-auto">
          <table className={table}>
            <thead>
              <tr>
                {['Time', 'User', 'Action', 'Resource'].map((label) => (
                  <th key={label} scope="col" className={th}>{label}</th>
                ))}
                <th scope="col" className={th}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className={tr}>
                  <td className={cn(td, mono, 'whitespace-nowrap')}>
                    {isoDateTime(log.created_at)}
                  </td>
                  <td className={td}>
                    <div className="font-mono text-xs">{log.user_email || 'System'}</div>
                    {log.user_role && <div className={cellSub}>{log.user_role}</div>}
                  </td>
                  <td className={td}>{actionMark(log.action)}</td>
                  <td className={td}>
                    <div>{log.resource_type}</div>
                    {log.resource_id && (
                      <div className={cn(cellSub, 'font-mono')} title={log.resource_id}>{log.resource_id.slice(0, 8)}</div>
                    )}
                  </td>
                  <td className={cn(td, 'text-right')}>
                    <button
                      type="button"
                      className={cn(outlineButton, smallButton)}
                      onClick={() => setViewingLog(log)}
                    >
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
          <p className={pagerCount}>
            Showing {(page - 1) * 50 + 1}–{Math.min(page * 50, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={outlineButton}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              aria-label="Previous page"
            >
              <ArrowLeft aria-hidden="true" />
              Previous
            </button>
            <span className={pagerPage}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className={outlineButton}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              aria-label="Next page"
            >
              Next
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}

      <Dialog open={!!viewingLog} onOpenChange={(open) => !open && setViewingLog(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className={dialogHeader}>
            {viewingLog && (
              <p className={eyebrow}>
                Audit log · <span className="font-mono normal-case tracking-normal">{viewingLog.id.slice(0, 8)}</span>
              </p>
            )}
            <DialogTitle className={dialogTitle}>Audit log details</DialogTitle>
          </DialogHeader>

          {viewingLog && (
            <div className="min-w-0 space-y-6">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className={eyebrow}>Time</dt>
                  <dd className="mt-0.5 font-mono text-sm tabular-nums">{isoDateTime(viewingLog.created_at)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className={eyebrow}>User</dt>
                  <dd className="mt-0.5 break-all font-mono text-sm">{viewingLog.user_email || 'System'}</dd>
                  {viewingLog.user_role && <dd className={cellSub}>{viewingLog.user_role}</dd>}
                </div>
                <div className="min-w-0">
                  <dt className={eyebrow}>Action</dt>
                  <dd className="mt-0.5">{actionMark(viewingLog.action)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className={eyebrow}>Resource</dt>
                  <dd className="mt-0.5 text-sm">{viewingLog.resource_type}</dd>
                  {viewingLog.resource_id && (
                    <dd className="break-all font-mono text-xs text-muted-foreground">{viewingLog.resource_id}</dd>
                  )}
                </div>
              </dl>

              {diffs.length > 0 && (
                <section aria-labelledby="audit-changes-heading" className="space-y-2">
                  <h3 id="audit-changes-heading" className={eyebrow}>Changes</h3>
                  <table className={cn(table, 'table-fixed')}>
                    <thead>
                      <tr>
                        <th scope="col" className={cn(th, 'w-1/4')}>Field</th>
                        <th scope="col" className={th}>Before</th>
                        <th scope="col" className={th}>After</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diffs.map((diff, index) => (
                        <tr key={index} className="border-b border-border last:border-b-0">
                          <td className={cn(td, 'align-top font-mono text-xs break-all')}>{diff.field}</td>
                          <td className={cn(td, 'align-top break-all text-muted-foreground line-through')}>
                            {renderValue(diff.old_value)}
                          </td>
                          <td className={cn(td, 'align-top break-all')}>
                            {renderValue(diff.new_value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}

              {diffs.length === 0 && (
                <p className={cn(emptyBlock, 'py-6 text-sm')}>
                  No changes to display
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
