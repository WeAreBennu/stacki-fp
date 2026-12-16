// Unit tests for the customer submission history list (issue #13): search,
// status filter and pagination behavior.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionHistoryList } from '@/components/submissions/SubmissionHistoryList';

global.fetch = vi.fn();

const mockSubmission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  reference: 'BS-ABC12345',
  status: 'submitted',
  form_data: {},
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
};

function mockFetchOnce(body: any) {
  (global.fetch as any).mockResolvedValueOnce({ ok: true, json: async () => body });
}

describe('SubmissionHistoryList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete (window as any).location;
    (window as any).location = { href: '' };
  });

  it('navigates to the detail page when a row is clicked, not just the View link', async () => {
    mockFetchOnce({ submissions: [mockSubmission], total: 1, page: 1, limit: 50, totalPages: 1 });
    render(<SubmissionHistoryList />);

    await waitFor(() => expect(screen.getByRole('link', { name: 'View' })).toBeInTheDocument());
    const row = screen.getByRole('link', { name: 'View' }).closest('tr') as HTMLTableRowElement;
    await userEvent.click(row);

    expect(window.location.href).toBe('/submissions/BS-ABC12345');
  });

  it('filters by date range using the styled date picker', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'From' }));
    const day = screen.getByRole('gridcell', { name: '15' }).querySelector('button') as HTMLButtonElement;
    await userEvent.click(day);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('date_from=');
  });

  it('filters by the To date too', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'To' }));
    const day = screen.getByRole('gridcell', { name: '15' }).querySelector('button') as HTMLButtonElement;
    await userEvent.click(day);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('date_to=');
  });

  it('clears search, status and date filters', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    const [clearButton] = screen.getAllByRole('button', { name: /clear search and filters/i });
    await userEvent.click(clearButton);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
    expect((global.fetch as any).mock.calls[2][0]).not.toContain('status=');
  });

  it('clicking the View link navigates without also triggering the row click handler twice', async () => {
    mockFetchOnce({ submissions: [mockSubmission], total: 1, page: 1, limit: 50, totalPages: 1 });
    render(<SubmissionHistoryList />);

    const link = await screen.findByRole('link', { name: 'View' });
    await userEvent.click(link);

    expect(window.location.href).toBe('');
  });

  it('fetches from /api/submissions/mine and renders rows', async () => {
    mockFetchOnce({ submissions: [mockSubmission], total: 1, page: 1, limit: 50, totalPages: 1 });

    render(<SubmissionHistoryList />);

    await waitFor(() => expect(screen.getByRole('link', { name: 'View' })).toBeInTheDocument());
    expect((global.fetch as any).mock.calls[0][0]).toContain('/api/submissions/mine');
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/submissions/BS-ABC12345');
  });

  it('shows the empty state when there are no submissions', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByText(/haven.t submitted/i)).toBeInTheDocument());
  });

  it('runs a search and includes it in the request', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'widget');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('search=widget');
  });

  it('toggles a status filter and resets to page 1', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('status=approved');
  });

  it('shows an error with retry when the fetch fails', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });

  it('shows a generic message when the fetch throws something other than an Error', async () => {
    (global.fetch as any).mockRejectedValue('network down');
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByText('Failed to load submissions')).toBeInTheDocument());
  });

  it('paginates with Previous and Next', async () => {
    const fakePage = (page: number) => ({
      submissions: [{ ...mockSubmission, reference: `BS-PAGE${page}` }],
      total: 120,
      page,
      limit: 50,
      totalPages: 3,
    });
    mockFetchOnce(fakePage(1));
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByText('Page 1 of 3')).toBeInTheDocument());

    mockFetchOnce(fakePage(2));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(screen.getByText('Page 2 of 3')).toBeInTheDocument());

    mockFetchOnce(fakePage(1));
    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    await waitFor(() => expect(screen.getByText('Page 1 of 3')).toBeInTheDocument());
  });

  it('ignores a stale request that resolves after a newer one, whether it succeeds or fails', async () => {
    let resolveFirst: (v: any) => void;
    let rejectSecond: (e: any) => void;
    (global.fetch as any)
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }))
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectSecond = reject; }));

    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));

    // The newer (second) request settles first, with an error.
    rejectSecond!(new Error('boom'));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());

    // The stale first request now resolves successfully; it must not undo
    // the error state the newer, in-flight-when-it-settled request left.
    resolveFirst!({ ok: true, json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 }) });
    await Promise.resolve();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('ignores a stale request that rejects after a newer one has already succeeded', async () => {
    let rejectFirst: (e: any) => void;
    let resolveSecond: (v: any) => void;
    (global.fetch as any)
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectFirst = reject; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveSecond = resolve; }));

    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));

    resolveSecond!({ ok: true, json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 }) });
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());

    rejectFirst!(new Error('stale failure'));
    await Promise.resolve();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('deselects a status filter that is already selected', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('status=approved');

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
    expect((global.fetch as any).mock.calls[2][0]).not.toContain('status=');
  });

  it('offers a draft status filter and resumes live drafts on click', async () => {
    const draftRow = {
      ...mockSubmission,
      id: 'draft-1',
      reference: '',
      status: 'draft',
      is_live_draft: true,
      resume_href: '/forms/build-sheet',
    };
    mockFetchOnce({ submissions: [draftRow], total: 1, page: 1, limit: 50, totalPages: 1 });
    render(<SubmissionHistoryList />);

    const continueLink = await screen.findByRole('link', { name: 'Continue' });
    expect(continueLink).toHaveAttribute('href', '/forms/build-sheet');
    await userEvent.click(continueLink.closest('tr') as HTMLTableRowElement);
    expect(window.location.href).toBe('/forms/build-sheet');

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'draft' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('status=draft');
  });

  it('falls back to /forms when a live draft omits resume_href', async () => {
    const draftRow = {
      ...mockSubmission,
      id: 'draft-2',
      reference: '',
      status: 'draft',
      is_live_draft: true,
    };
    mockFetchOnce({ submissions: [draftRow], total: 1, page: 1, limit: 50, totalPages: 1 });
    render(<SubmissionHistoryList />);

    const continueLink = await screen.findByRole('link', { name: 'Continue' });
    expect(continueLink).toHaveAttribute('href', '/forms');
  });
});
