import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';

describe('SubmissionVersionHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not fetch until expanded', () => {
    render(<SubmissionVersionHistory submissionId="sub-1" />);
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('fetches and displays versions once expanded', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'v1',
          submission_id: 'sub-1',
          edited_by: 'admin-1',
          edit_reason: 'Customer requested a spec change',
          old_data: { width: 10 },
          new_data: { width: 12 },
          created_at: '2026-01-01T00:00:00Z',
        },
      ],
    } as any);

    render(<SubmissionVersionHistory submissionId="sub-1" />);
    await user.click(screen.getByRole('button', { name: /show version history/i }));

    await waitFor(() =>
      expect(screen.getByText('Customer requested a spec change')).toBeInTheDocument()
    );
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/versions');
  });

  it('shows an empty state when there are no versions', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => [] } as any);

    render(<SubmissionVersionHistory submissionId="sub-1" />);
    await user.click(screen.getByRole('button', { name: /show version history/i }));

    await waitFor(() => expect(screen.getByText(/no edits to form data yet/i)).toBeInTheDocument());
  });

  it('shows an error when the fetch fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({ ok: false, json: async () => ({}) } as any);

    render(<SubmissionVersionHistory submissionId="sub-1" />);
    await user.click(screen.getByRole('button', { name: /show version history/i }));

    await waitFor(() =>
      expect(screen.getByText(/failed to load version history/i)).toBeInTheDocument()
    );
  });
});
