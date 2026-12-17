// Admin submission list: search, status filters, a company filter from the
// URL (?company=<slug>, #199), bulk status changes, CSV export of the
// current page, paging, and the edit dialog.
// Part of Issue #15 - Implement Admin Submission Management

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ListFetchError } from './ListFetchError';
import { CompanyFilterNote } from './CompanyFilterNote';
import { companyFromUrl } from '@/lib/submissions/companyFromUrl';
import { StatusMark, MarkDot, markClass } from './StatusMark';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import { ArrowLeft, ArrowRight, Download, Plus, Search } from 'lucide-react';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { eyebrow, fieldClass, pageHeader, pageTitle } from '@/components/ui/traveler';
import {
  chip,
  emptyBlock,
  linkButton,
  mono,
  outlineButton,
  pageFacts,
  pageMain,
  pagerCount,
  pagerPage,
  primaryButton,
  smallButton,
  table,
  td,
  th,
  tr,
} from './adminStyles';
import type { SubmissionWithUser, SubmissionStatus } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import { isoDate } from '@/lib/format/isoDate';
import { isDefaultListView, readSubmissionList, writeSubmissionList } from '@/lib/submissions/listCache';
import { cn } from '@/lib/utils';

const STATUS_FILTER_OPTIONS: SubmissionStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
const BULK_STATUS_OPTIONS: SubmissionStatus[] = ['under_review', 'approved', 'rejected'];
export const PAGE_SIZE = 50;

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
  company?: { name: string } | null;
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
  // Empty until the browser reads the URL. The server has no window, and the
  // first client render must match the server so hydration does not mismatch.
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus[]>([]);
  const [filterReady, setFilterReady] = useState(false);
  // The company slug from the URL, and its name once loaded (null: no such company).
  const [company, setCompany] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string | null | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<SubmissionStatus>('under_review');
  const [viewingSubmission, setViewingSubmission] = useState<SubmissionWithUser | null>(null);

  useLayoutEffect(() => {
    const search = window.location.search;
    const status = statusFromUrl(search);
    setStatusFilter(status);
    setCompany(companyFromUrl(search));
    const saved = readSubmissionList(window.location.pathname, search);
    if (saved && isDefaultListView(1, '', status, status)) {
      setSubmissions(saved.submissions);
      setTotal(saved.total);
      setTotalPages(saved.totalPages);
      setHasLoaded(true);
      setLoading(false);
    }
    setFilterReady(true);
  }, []);

  useLayoutEffect(() => {
    if (hasLoaded) document.documentElement.removeAttribute('data-cached-page');
  }, [hasLoaded]);

  // A new search, filter or page shows different rows, so a selection made
  // on the old ones is dropped: bulk updates only ever touch visible rows.
  // Wait until the URL filter is known, or the first request drops it.
  useEffect(() => {
    if (!filterReady) return;
    setSelectedIds([]);
    fetchSubmissions();
  }, [page, statusFilter, query, filterReady]);

  const fetchSubmissions = async () => {
    // Filters can change faster than responses arrive; only the latest wins
    const requestId = ++latestRequest.current;
    const search = window.location.search;
    const cacheable = isDefaultListView(page, query.text, statusFilter, statusFromUrl(search));
    const saved = cacheable ? readSubmissionList(window.location.pathname, search) : undefined;
    try {
      if (!saved) setLoading(true);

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

      if (company) {
        params.append('company', company);
      }

      const response = await authFetch(`/api/submissions?${params}`);
      if (!response.ok) throw new Error('Failed to fetch submissions');

      const data: SubmissionListResponse = await response.json();
      if (requestId !== latestRequest.current) return;
      setError(null);
      setSubmissions(data.submissions);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setCompanyName(data.company === null ? null : data.company?.name);
      if (cacheable) {
        writeSubmissionList(window.location.pathname, search, {
          submissions: data.submissions,
          total: data.total,
          totalPages: data.totalPages,
        });
      }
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

  const selectableIds = submissions.filter((s) => !s.is_live_draft).map((s) => s.id);

  const handleSelectAll = () => {
    if (selectedIds.length === selectableIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableIds);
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
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Submissions</p>
          <h1 className={pageTitle}>Submissions</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {hasLoaded && (
            <p className={pageFacts}>
              {total} {filtered ? 'matching' : 'total'} submission{total !== 1 ? 's' : ''}
            </p>
          )}
          <button type="button" onClick={handleExportCSV} className={outlineButton} disabled={!hasLoaded}>
            <Download aria-hidden="true" />
            Export CSV
          </button>
          <a href="/submissions" className={outlineButton}>
            My submissions
          </a>
          <a href="/forms" className={primaryButton}>
            <Plus aria-hidden="true" />
            New build sheet
          </a>
        </div>
      </header>

      <section aria-label="Search and filter" className="space-y-4">
        {company && <CompanyFilterNote slug={company} name={companyName} />}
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
            <button type="submit" className={primaryButton}>
              <Search aria-hidden="true" />
              Search
            </button>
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
              className={chip}
            >
              {status.replace(/_/g, ' ')}
            </button>
          ))}
          {filtered && (
            <button
              type="button"
              onClick={clearSearchAndFilters}
              className={cn(linkButton, 'ml-1')}
            >
              Clear search and filters
            </button>
          )}
        </fieldset>
      </section>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary bg-accent px-4 py-3">
          <span className="text-sm font-semibold">
            {selectedIds.length} submission{selectedIds.length !== 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="bulk-status" className="text-sm">New status</label>
            <select
              id="bulk-status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as SubmissionStatus)}
              className={cn(fieldClass, 'w-auto')}
            >
              {BULK_STATUS_OPTIONS.map(option => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleBulkUpdate} className={primaryButton}>
              Update status
            </button>
            <button type="button" onClick={() => setSelectedIds([])} className={outlineButton}>
              Clear
            </button>
          </div>
        </div>
      )}

      {error && <ListFetchError message={error} onRetry={fetchSubmissions} />}

      {!hasLoaded ? (
        <PageSkeleton label="Loading submissions..." kind="table" />
      ) : (
        <div aria-busy={loading} className={cn('transition-opacity', loading && 'opacity-60')}>
          {submissions.length === 0 ? (
            <div className={cn(emptyBlock, 'space-y-3')}>
              {filtered ? (
                <>
                  <p className="font-semibold text-foreground">No submissions match</p>
                  <p className="text-sm">
                    {query.text && <>Search “{query.text}”</>}
                    {query.text && statusFilter.length > 0 && ' · '}
                    {statusFilter.length > 0 && `Status: ${statusFilter.map((s) => STATUS_LABELS[s]).join(', ')}`}
                  </p>
                  <button type="button" onClick={clearSearchAndFilters} className={outlineButton}>
                    Clear search and filters
                  </button>
                </>
              ) : (
                <p>No submissions yet</p>
              )}
            </div>
          ) : (
            // relative: keeps the sr-only header text inside the scroll box, or it widens the page on phones.
            <div className="relative overflow-x-auto">
              <table className={table}>
                <thead>
                  <tr>
                    <th scope="col" className={cn(th, 'w-10')}>
                      <input
                        type="checkbox"
                        aria-label="Select all on this page"
                        checked={selectableIds.length > 0 && selectedIds.length === selectableIds.length}
                        disabled={selectableIds.length === 0}
                        onChange={handleSelectAll}
                        className="size-4 accent-primary"
                      />
                    </th>
                    {['ID', 'Document', 'Client', 'Status', 'Received'].map((label) => (
                      <th key={label} scope="col" className={th}>{label}</th>
                    ))}
                    <th scope="col" className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => {
                    const shortId = submission.id.slice(0, 8);
                    return (
                      <tr
                        key={submission.id}
                        data-state={selectedIds.includes(submission.id) ? 'selected' : undefined}
                        className={cn(tr, 'cursor-pointer data-[state=selected]:bg-accent')}
                        onClick={() => setViewingSubmission(submission)}
                      >
                        <td className={td} onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select submission ${shortId}`}
                            checked={selectedIds.includes(submission.id)}
                            disabled={Boolean(submission.is_live_draft)}
                            onChange={() => handleSelectOne(submission.id)}
                            className="size-4 accent-primary"
                          />
                        </td>
                        <td className={cn(td, mono)} title={submission.id}>{shortId}</td>
                        <td className={cn(td, mono)}>{formatDocumentReference(submission)}</td>
                        <td className={cn(td, 'max-w-64 truncate font-mono text-xs')}>{submission.user_email}</td>
                        <td className={td}>
                          <div className="flex flex-col items-start gap-1">
                            <StatusMark status={submission.status} />
                            {submission.pending_edit_request && (
                              <span role="status" className={cn(markClass, 'text-warning')}>
                                <MarkDot />
                                Edit requested
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={cn(td, mono)}>{isoDate(submission.created_at)}</td>
                        <td className={cn(td, 'text-right')}>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setViewingSubmission(submission); }}
                            className={cn(outlineButton, smallButton)}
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
          <p className={pagerCount}>
            Showing {first}–{last} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={outlineButton}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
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
            >
              Next
              <ArrowRight aria-hidden="true" />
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
          onEditRequestResolved={fetchSubmissions}
        />
      )}
    </main>
  );
}
