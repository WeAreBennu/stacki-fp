// Customer submission history (issue #13): search, status filter, date
// filter and pagination over the signed-in customer's own submissions only.
// Scoping is enforced server-side (/api/submissions/mine always forces
// filters.user_id to the signed-in user), not by anything in this component.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { StatusMark } from '@/components/admin/StatusMark';
import { eyebrow, fieldClass, pageHeader, pageTitle } from '@/components/ui/traveler';
import {
  emptyBlock,
  linkButton,
  mono,
  outlineButton,
  pageFacts,
  pageMain,
  pagerCount,
  pagerPage,
  primaryButton,
  table,
  td,
  th,
  tr,
  chip,
} from '@/components/admin/adminStyles';
import type { CustomerSubmission, SubmissionStatus } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { isoDate } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';
import { ListFetchError } from '@/components/admin/ListFetchError';
import { DateField } from '@/components/ui/DateField';

const STATUS_FILTER_OPTIONS: SubmissionStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
export const PAGE_SIZE = 50;

interface MineResponse {
  submissions: CustomerSubmission[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SubmissionHistoryListProps {
  // Shown under the page heading, e.g. the draft saved confirmation.
  notice?: ReactNode;
}

export function SubmissionHistoryList({ notice }: SubmissionHistoryListProps) {
  const [submissions, setSubmissions] = useState<CustomerSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const latestRequest = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ text: '', run: 0 });
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchSubmissions();
  }, [page, statusFilter, dateFrom, dateTo, query]);

  const fetchSubmissions = async () => {
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (query.text) params.append('search', query.text);
      if (statusFilter.length > 0) params.append('status', statusFilter.join(','));
      if (dateFrom) params.append('date_from', new Date(dateFrom).toISOString());
      if (dateTo) params.append('date_to', new Date(dateTo).toISOString());

      const response = await authFetch(`/api/submissions/mine?${params}`);
      if (!response.ok) throw new Error('Failed to fetch submissions');

      const data: MineResponse = await response.json();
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

  const handleStatusChange = (status: SubmissionStatus) => {
    setStatusFilter((prev) => (prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]));
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter([]);
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setQuery((q) => ({ text: '', run: q.run + 1 }));
  };

  const filtered = query.text !== '' || statusFilter.length > 0 || dateFrom !== '' || dateTo !== '';
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Your submissions</p>
          <h1 className={pageTitle}>Submission history</h1>
        </div>
        {hasLoaded && (
          <p className={pageFacts}>
            {total} {filtered ? 'matching' : 'total'} submission{total !== 1 ? 's' : ''}
          </p>
        )}
      </header>

      {notice}

      <section aria-label="Search and filter" className="space-y-4">
        <form
          role="search"
          className="flex max-w-2xl flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
        >
          <label htmlFor="history-search" className={eyebrow}>Search</label>
          <div className="flex gap-2">
            <input
              id="history-search"
              type="search"
              placeholder="Search your submissions..."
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
          {STATUS_FILTER_OPTIONS.map((status) => (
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
        </fieldset>

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="history-date-from" className={eyebrow}>From</label>
            <DateField
              id="history-date-from"
              value={dateFrom}
              onChange={(value) => {
                setDateFrom(value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="history-date-to" className={eyebrow}>To</label>
            <DateField
              id="history-date-to"
              value={dateTo}
              onChange={(value) => {
                setDateTo(value);
                setPage(1);
              }}
            />
          </div>
          {filtered && (
            <button type="button" onClick={clearFilters} className={linkButton}>
              Clear search and filters
            </button>
          )}
        </div>
      </section>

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
                  <button type="button" onClick={clearFilters} className={outlineButton}>
                    Clear search and filters
                  </button>
                </>
              ) : (
                <p>You haven&rsquo;t submitted any build sheets yet</p>
              )}
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className={table}>
                <thead>
                  <tr>
                    {['Document', 'Status', 'Received'].map((label) => (
                      <th key={label} scope="col" className={th}>{label}</th>
                    ))}
                    <th scope="col" className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => {
                    const href = submission.is_live_draft
                      ? (submission.resume_href ?? '/forms')
                      : `/submissions/${submission.reference}`;
                    return (
                      <tr
                        key={submission.id}
                        className={cn(tr, 'cursor-pointer')}
                        onClick={() => { window.location.href = href; }}
                      >
                        <td className={cn(td, mono)}>{formatDocumentReference(submission)}</td>
                        <td className={td}><StatusMark status={submission.status} /></td>
                        <td className={cn(td, mono)}>{isoDate(submission.created_at)}</td>
                        <td className={cn(td, 'text-right')}>
                          <a
                            href={href}
                            className={cn(outlineButton, 'h-8 px-2.5')}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {submission.is_live_draft ? 'Continue' : 'View'}
                          </a>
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
          <p className={pagerCount}>Showing {first}–{last} of {total}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={outlineButton}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ArrowLeft aria-hidden="true" />
              Previous
            </button>
            <span className={pagerPage}>Page {page} of {totalPages}</span>
            <button
              type="button"
              className={outlineButton}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </main>
  );
}
