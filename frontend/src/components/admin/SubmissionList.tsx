// Admin submission list: search, status filters, bulk status changes,
// CSV export of the current page, paging, and the edit dialog.
// Part of Issue #15 - Implement Admin Submission Management

import { useState, useEffect, useRef } from 'react';
import { ListFetchError } from './ListFetchError';
import { StatusMark } from './StatusMark';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import { eyebrow, fieldClass, pageHeader, pageTitle, quietButton } from '@/components/ui/traveler';
import type { SubmissionWithUser, SubmissionStatus } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import { isoDate } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';

const STATUS_FILTER_OPTIONS: SubmissionStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
const BULK_STATUS_OPTIONS: SubmissionStatus[] = ['under_review', 'approved', 'rejected'];
export const PAGE_SIZE = 50;

const primaryButton =
  'inline-flex h-9 items-center justify-center rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

// The dashboard's queue links here as ?status=<status>; unknown values are ignored.
export function statusFromUrl(search: string): SubmissionStatus[] {
  const status = new URLSearchParams(search).get('status');
  return STATUS_FILTER_OPTIONS.filter((option) => option === status);
}

interface SubmissionListResponse {
  submissions: SubmissionWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function SubmissionList() {
  const [submissions, setSubmissions] = useState<SubmissionWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const latestRequest = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  // The search that was last run; `run` makes searching the same text again refetch.
  const [query, setQuery] = useState({ text: '', run: 0 });
  // Only ever rendered in the browser: RequireAuth renders its children after the client-side access check.
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus[]>(() => statusFromUrl(window.location.search));
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<SubmissionStatus>('under_review');
  const [viewingSubmission, setViewingSubmission] = useState<SubmissionWithUser | null>(null);

  // A new search, filter or page shows different rows, so a selection made
  // on the old ones is dropped: bulk updates only ever touch visible rows.
  useEffect(() => {
    setSelectedIds([]);
    fetchSubmissions();
  }, [page, statusFilter, query]);

  const fetchSubmissions = async () => {
    // Filters can change faster than responses arrive; only the latest wins
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: String(PAGE_SIZE),
      });

      if (query.text) {
        params.append('search', query.text);
      }

      if (statusFilter.length > 0) {
        params.append('status', statusFilter.join(','));
      }

      const response = await authFetch(`/api/submissions?${params}`);
      if (!response.ok) throw new Error('Failed to fetch submissions');

      const data: SubmissionListResponse = await response.json();
      if (requestId !== latestRequest.current) return;
      setError(null);
      setSubmissions(data.submissions);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load submissions');
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setHasLoaded(true);
      }
    }
  };

  const handleSearch = () => {
    setPage(1);
    setQuery((q) => ({ text: search, run: q.run + 1 }));
  };

  const clearSearchAndFilters = () => {
    setSearch('');
    setStatusFilter([]);
    setPage(1);
    setQuery((q) => ({ text: '', run: q.run + 1 }));
  };

  const handleStatusChange = (status: SubmissionStatus) => {
    setStatusFilter(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
    setPage(1);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === submissions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(submissions.map(s => s.id));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(sid => sid !== id)
        : [...prev, id]
    );
  };

  const handleBulkUpdate = async () => {
    try {
      const response = await authFetch('/api/submissions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          status: bulkStatus,
        }),
      });

      if (!response.ok) throw new Error('Failed to update submissions');

      setSelectedIds([]);
      fetchSubmissions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update submissions');
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'User Email', 'Status', 'Created At', 'Company'];
    const rows = submissions.map(s => [
      s.id,
      s.user_email,
      s.status,
      s.created_at,
      s.form_data?.company_name || '',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `submissions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = query.text !== '' || statusFilter.length > 0;
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <main className="space-y-8 px-4 py-8 sm:px-8">
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Submissions</p>
          <h1 className={pageTitle}>Submissions</h1>
        </div>
        <div className="flex items-center gap-4">
          {hasLoaded && (
            <p className="font-mono text-sm tabular-nums text-muted-foreground">
              {total} {filtered ? 'matching' : 'total'} submission{total !== 1 ? 's' : ''}
            </p>
          )}
          <button type="button" onClick={handleExportCSV} className={quietButton} disabled={!hasLoaded}>
            Export CSV
          </button>
        </div>
      </header>

      <section aria-label="Search and filter" className="space-y-4">
        <form
          role="search"
          className="flex max-w-2xl flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
        >
          <label htmlFor="submission-search" className={eyebrow}>Search</label>
          <div className="flex gap-2">
            <input
              id="submission-search"
              type="search"
              placeholder="Search submissions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={cn(fieldClass, 'min-w-0 flex-1')}
            />
            <button type="submit" className={primaryButton}>Search</button>
          </div>
        </form>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className={cn(eyebrow, 'mb-1.5 w-full')}>Status</legend>
          {STATUS_FILTER_OPTIONS.map(status => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter.includes(status)}
              onClick={() => handleStatusChange(status)}
              className={cn(
                'rounded-sm border px-2.5 py-1 font-mono text-xs uppercase tracking-wider outline-none focus-visible:ring-2 focus-visible:ring-ring',
                'border-input bg-card text-foreground hover:bg-muted',
                'aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background',
              )}
            >
              {status.replace(/_/g, ' ')}
            </button>
          ))}
          {filtered && (
            <button
              type="button"
              onClick={clearSearchAndFilters}
              className="ml-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Clear search and filters
            </button>
          )}
        </fieldset>
      </section>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-primary bg-accent px-4 py-3">
          <span className="text-sm font-medium">
            {selectedIds.length} submission{selectedIds.length !== 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="bulk-status" className="text-sm">New status</label>
            <select
              id="bulk-status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as SubmissionStatus)}
              className={fieldClass}
            >
              {BULK_STATUS_OPTIONS.map(option => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleBulkUpdate} className={primaryButton}>
              Update Status
            </button>
            <button type="button" onClick={() => setSelectedIds([])} className={quietButton}>
              Clear
            </button>
          </div>
        </div>
      )}

      {error && <ListFetchError message={error} onRetry={fetchSubmissions} />}

      {!hasLoaded ? (
        <p role="status" className="text-sm text-muted-foreground">Loading submissions...</p>
      ) : (
        <div aria-busy={loading} className={cn('transition-opacity', loading && 'opacity-60')}>
          {submissions.length === 0 ? (
            <div className="space-y-3 border-y border-foreground py-10 text-center">
              {filtered ? (
                <>
                  <p className="font-medium">No submissions match</p>
                  <p className="text-sm text-muted-foreground">
                    {query.text && <>Search “{query.text}”</>}
                    {query.text && statusFilter.length > 0 && ' · '}
                    {statusFilter.length > 0 && `Status: ${statusFilter.map((s) => STATUS_LABELS[s]).join(', ')}`}
                  </p>
                  <button type="button" onClick={clearSearchAndFilters} className={quietButton}>
                    Clear search and filters
                  </button>
                </>
              ) : (
                <p className="text-muted-foreground">No submissions yet</p>
              )}
            </div>
          ) : (
            // relative: keeps the sr-only header text inside the scroll box, or it widens the page on phones.
            <div className="relative overflow-x-auto">
              <table className="w-full border-y border-foreground text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="w-10 py-2 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select all on this page"
                        checked={selectedIds.length === submissions.length && submissions.length > 0}
                        onChange={handleSelectAll}
                        className="size-4 accent-primary"
                      />
                    </th>
                    {['ID', 'Document', 'Client', 'Status', 'Received'].map((label) => (
                      <th key={label} scope="col" className={cn(eyebrow, 'px-3 py-2 font-normal')}>{label}</th>
                    ))}
                    <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => {
                    const shortId = submission.id.slice(0, 8);
                    return (
                      <tr
                        key={submission.id}
                        className={cn(
                          'border-b border-border last:border-b-0 hover:bg-muted/60',
                          selectedIds.includes(submission.id) && 'bg-accent hover:bg-accent',
                        )}
                      >
                        <td className="py-2.5 pr-2">
                          <input
                            type="checkbox"
                            aria-label={`Select submission ${shortId}`}
                            checked={selectedIds.includes(submission.id)}
                            onChange={() => handleSelectOne(submission.id)}
                            className="size-4 accent-primary"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs" title={submission.id}>{shortId}</td>
                        <td className="px-3 py-2.5 font-mono text-xs">{formatDocumentReference(submission)}</td>
                        <td className="max-w-64 truncate px-3 py-2.5">{submission.user_email}</td>
                        <td className="px-3 py-2.5"><StatusMark status={submission.status} /></td>
                        <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{isoDate(submission.created_at)}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setViewingSubmission(submission)}
                            className={cn(quietButton, 'h-8')}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs tabular-nums text-muted-foreground">
            Showing {first}–{last} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={quietButton}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </button>
            <span className="px-2 font-mono text-xs tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className={quietButton}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </button>
          </div>
        </nav>
      )}

      {viewingSubmission && (
        <SubmissionEditDialog
          submission={viewingSubmission}
          onClose={() => setViewingSubmission(null)}
          onUpdated={() => {
            setViewingSubmission(null);
            fetchSubmissions();
          }}
          onConflict={(latest) =>
            setSubmissions(prev => prev.map(s => (s.id === latest.id ? latest : s)))
          }
        />
      )}
    </main>
  );
}
