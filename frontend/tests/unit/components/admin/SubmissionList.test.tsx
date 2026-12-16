// Unit tests for SubmissionList component
// Part of Issue #15 - Implement Admin Submission Management

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionList, statusFromUrl } from '@/components/admin/SubmissionList';
import { clearPageCache } from '@/lib/layout/pageCache';

// Mock fetch
global.fetch = vi.fn();

const mockSubmissions = [
  {
    id: '123e4567-e89b-12d3-a456-426614174000',
    user_id: '123e4567-e89b-12d3-a456-426614174001',
    user_email: 'user@example.com',
    user_role: 'client',
    status: 'submitted',
    form_data: {},
    reviewed_by: null,
    review_notes: null,
    reviewer_email: null,
    created_at: '2026-09-15T10:00:00Z',
    updated_at: '2026-09-15T10:00:00Z',
    submitted_at: '2026-09-15T10:00:00Z',
  },
];

describe('SubmissionList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearPageCache();
  });

  it('shows a pending-edit-request indicator on a flagged submission (#88)', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: [{ ...mockSubmissions[0], pending_edit_request: true }],
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    expect(await screen.findByText(/edit requested/i)).toBeInTheDocument();
  });

  it('should render loading state initially', () => {
    (global.fetch as any).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<SubmissionList />);
    expect(screen.getByText(/loading submissions/i)).toBeInTheDocument();
  });

  it('should fetch and display submissions', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });

  });

  it('opens the submission dialog when a row is clicked, not just the View button', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ submissions: mockSubmissions, total: 1, page: 1, limit: 50, totalPages: 1 }),
    });

    render(<SubmissionList />);
    await waitFor(() => expect(screen.getByText('user@example.com')).toBeInTheDocument());

    await userEvent.click(screen.getByText('user@example.com'));
    expect(screen.getByText('Submission details')).toBeInTheDocument();
  });

  it('does not open the dialog when toggling a row checkbox', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ submissions: mockSubmissions, total: 1, page: 1, limit: 50, totalPages: 1 }),
    });

    render(<SubmissionList />);
    await waitFor(() => expect(screen.getByText('user@example.com')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('checkbox', { name: /select submission/i }));
    expect(screen.queryByText('Submission details')).not.toBeInTheDocument();
  });

  it('should display the document number and revision when present', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: [{ ...mockSubmissions[0], document_number: 'FM-1234', document_revision: 'B' }],
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('FM-1234 Rev B')).toBeInTheDocument();
    });
  });

  it('should display the document number alone when revision is absent', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: [{ ...mockSubmissions[0], document_number: 'FM-1234', document_revision: null }],
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('FM-1234')).toBeInTheDocument();
    });
  });

  it('should display a dash when document number is absent', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });

    const dashCells = screen.getAllByText('-');
    expect(dashCells.length).toBeGreaterThan(0);
  });

  it('should display error when fetch fails', async () => {
    (global.fetch as any).mockRejectedValue(new Error('Network error'));

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('should display empty state when no submissions', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: [],
        total: 0,
        page: 1,
        limit: 50,
        totalPages: 0,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText(/^No submissions (yet|match)$/)).toBeInTheDocument();
    });
  });

  it('should handle search input', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search submissions...')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search submissions...');
    await user.type(searchInput, 'test search');

    expect(searchInput).toHaveValue('test search');
  });

  it('should trigger search on button click', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    });

    const searchButton = screen.getByRole('button', { name: 'Search' });
    await user.click(searchButton);

    expect(global.fetch).toHaveBeenCalled();
  });

  it('should display status badges correctly', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });
    
    // Status badge should be visible
    const statusBadges = screen.getAllByText('submitted');
    expect(statusBadges.length).toBeGreaterThan(0);
  });

  it('should display pagination when multiple pages', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 100,
        page: 1,
        limit: 50,
        totalPages: 2,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Previous')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('should navigate to next page', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 100,
        page: 1,
        limit: 50,
        totalPages: 2,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('Next')).toBeInTheDocument();
    });

    const nextButton = screen.getByText('Next');
    await user.click(nextButton);

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('should display total count', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 42,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('42 total submissions')).toBeInTheDocument();
    });
  });


  it('should display export CSV button', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('Export CSV')).toBeInTheDocument();
    });
  });

  it('should handle checkbox selection', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThan(0);

    await user.click(checkboxes[1]); // Click first submission checkbox

    await waitFor(() => {
      expect(screen.getByText(/1 submission selected/i)).toBeInTheDocument();
    });
  });

  it('should display bulk actions when items selected', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[1]);

    await waitFor(() => {
      expect(screen.getByText('Update status')).toBeInTheDocument();
      expect(screen.getByText('Clear')).toBeInTheDocument();
    });
  });

  it('should handle bulk status update', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: mockSubmissions,
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => {
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[1]);

    await waitFor(() => {
      expect(screen.getByText('Update status')).toBeInTheDocument();
    });

    const updateButton = screen.getByText('Update status');
    await user.click(updateButton);

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/bulk',
      expect.objectContaining({
        method: 'POST',
      })
    );
  });

  it('disables bulk selection for live drafts and excludes them from select-all', async () => {
    const liveDraft = {
      ...mockSubmissions[0],
      id: 'draft-0001-0000-0000-000000000000',
      status: 'draft',
      is_live_draft: true,
      user_email: 'drafter@example.com',
    };
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        submissions: [liveDraft, mockSubmissions[0]],
        total: 2,
        page: 1,
        limit: 50,
        totalPages: 1,
      }),
    });

    const user = userEvent.setup();
    render(<SubmissionList />);

    await waitFor(() => expect(screen.getByText('drafter@example.com')).toBeInTheDocument());

    const draftCheckbox = screen.getByRole('checkbox', { name: /select submission draft-00/i });
    expect(draftCheckbox).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: /select all on this page/i }));
    expect(screen.getByText(/1 submission selected/i)).toBeInTheDocument();
  });

  it('links directly to the build sheet form and personal submissions from the header', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 }),
    });

    render(<SubmissionList />);

    expect(await screen.findByRole('link', { name: /new build sheet/i })).toHaveAttribute('href', '/forms');
    expect(screen.getByRole('link', { name: /my submissions/i })).toHaveAttribute('href', '/submissions');
  });
});

describe('SubmissionList status from the URL', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearPageCache();
    window.history.replaceState(null, '', '/admin/submissions');
  });

  it('reads one known status and ignores anything else', () => {
    expect(statusFromUrl('?status=under_review')).toEqual(['under_review']);
    expect(statusFromUrl('?status=archived')).toEqual([]);
    expect(statusFromUrl('')).toEqual([]);
  });

  it('starts filtered when the dashboard links here with ?status=', async () => {
    window.history.replaceState(null, '', '/admin/submissions?status=approved');
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 1 }),
    });

    render(<SubmissionList />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect((global.fetch as any).mock.calls[0][0]).toContain('status=approved');
  });
});

describe('SubmissionList search, empty states and paging', () => {
  const listResponse = (overrides: Record<string, unknown> = {}) => ({
    ok: true,
    json: async () => ({ submissions: mockSubmissions, total: 1, page: 1, limit: 50, totalPages: 1, ...overrides }),
  });
  const lastUrl = () => (global.fetch as any).mock.calls.at(-1)[0] as string;

  beforeEach(() => {
    vi.clearAllMocks();
    clearPageCache();
    window.history.replaceState(null, '', '/admin/submissions');
  });

  it('says what was searched when nothing matches, and Clear search and filters resets everything', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValue(listResponse());
    render(<SubmissionList />);
    await screen.findByText('user@example.com');

    (global.fetch as any).mockResolvedValue(listResponse({ submissions: [], total: 0, totalPages: 0 }));
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'nobody');
    await user.click(screen.getByRole('button', { name: 'approved' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('No submissions match')).toBeInTheDocument();
    expect(screen.getByText('Search “nobody” · Status: Approved')).toBeInTheDocument();
    expect(screen.getByText('0 matching submissions')).toBeInTheDocument();

    (global.fetch as any).mockResolvedValue(listResponse());
    await user.click(screen.getAllByRole('button', { name: 'Clear search and filters' })[0]);

    expect(await screen.findByText('user@example.com')).toBeInTheDocument();
    expect(lastUrl()).toBe('/api/submissions?page=1&limit=50');
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'approved' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows "No submissions yet" when there is nothing at all', async () => {
    (global.fetch as any).mockResolvedValue(listResponse({ submissions: [], total: 0, totalPages: 0 }));
    render(<SubmissionList />);
    expect(await screen.findByText('No submissions yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear search and filters' })).not.toBeInTheDocument();
  });

  it('runs the search again when the same text is searched twice', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValue(listResponse());
    render(<SubmissionList />);
    await screen.findByText('user@example.com');

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'acme{Enter}');
    await waitFor(() => expect(lastUrl()).toContain('search=acme'));
    const calls = (global.fetch as any).mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect((global.fetch as any).mock.calls.length).toBe(calls + 1));
  });

  it('pages through results with a range and Previous / Next', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValue(listResponse({ total: 120, totalPages: 3 }));
    render(<SubmissionList />);

    const pager = await screen.findByRole('navigation', { name: 'Pagination' });
    expect(pager).toHaveTextContent('Showing 1–50 of 120');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(lastUrl()).toBe('/api/submissions?page=2&limit=50'));
    expect(pager).toHaveTextContent('Showing 51–100 of 120');
    expect(pager).toHaveTextContent('Page 2 of 3');

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(pager).toHaveTextContent('Showing 101–120 of 120'));
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() => expect(lastUrl()).toBe('/api/submissions?page=2&limit=50'));
  });

  it('hides paging when everything fits on one page', async () => {
    (global.fetch as any).mockResolvedValue(listResponse());
    render(<SubmissionList />);
    await screen.findByText('user@example.com');
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('drops the selection when a filter changes, so bulk updates only touch visible rows', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValue(listResponse());
    render(<SubmissionList />);

    await user.click(await screen.findByRole('checkbox', { name: 'Select submission 123e4567' }));
    expect(screen.getByText('1 submission selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() => expect(screen.queryByText('1 submission selected')).not.toBeInTheDocument());
  });

  it('names every checkbox and the bulk status field', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValue(listResponse());
    render(<SubmissionList />);

    await user.click(await screen.findByRole('checkbox', { name: 'Select submission 123e4567' }));
    expect(screen.getByRole('checkbox', { name: 'Select all on this page' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'New status' })).toHaveValue('under_review');
    expect(screen.getByText('1 submission selected')).toBeInTheDocument();
  });
});
