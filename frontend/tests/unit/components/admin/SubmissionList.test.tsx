// Unit tests for SubmissionList component
// Part of Issue #15 - Implement Admin Submission Management

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionList, statusFromUrl } from '@/components/admin/SubmissionList';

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

    expect(screen.getByText('client')).toBeInTheDocument();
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
      expect(screen.getByText('No submissions found')).toBeInTheDocument();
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
      expect(screen.getByText('Search')).toBeInTheDocument();
    });

    const searchButton = screen.getByText('Search');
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
      expect(screen.getByText('Update Status')).toBeInTheDocument();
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
      expect(screen.getByText('Update Status')).toBeInTheDocument();
    });

    const updateButton = screen.getByText('Update Status');
    await user.click(updateButton);

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/bulk',
      expect.objectContaining({
        method: 'POST',
      })
    );
  });
});

describe('SubmissionList status from the URL', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
