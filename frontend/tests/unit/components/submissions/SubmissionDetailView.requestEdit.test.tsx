// Unit tests for the "Request an edit" action (issue #88): only shown while
// the submission is 'submitted', and posts to the edit-requests endpoint.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionDetailView } from '@/components/submissions/SubmissionDetailView';

global.fetch = vi.fn();

const baseSubmission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  form_id: null,
  form_schema_id: 'schema-1',
  reference: 'BS-ABC12345',
  form_data: { field1: 'value1' },
  version: 1,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-16T10:00:00Z',
};

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: () => Promise.resolve(body) };
}

describe('SubmissionDetailView: request an edit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue(jsonResponse([]));
  });

  it('shows the action only while the submission is submitted', () => {
    const { rerender } = render(
      <SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />
    );
    expect(screen.getByRole('button', { name: /request an edit/i })).toBeInTheDocument();

    rerender(<SubmissionDetailView submission={{ ...baseSubmission, status: 'approved' }} />);
    expect(screen.queryByRole('button', { name: /request an edit/i })).not.toBeInTheDocument();
  });

  it('sends the message and confirms once sent', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Please widen the dicing street');

    (global.fetch as any).mockResolvedValueOnce(jsonResponse({ id: 'r1', status: 'pending' }, true));
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(global.fetch).toHaveBeenCalledWith(
      `/api/submissions/mine/${baseSubmission.reference}/edit-requests`,
      expect.objectContaining({ method: 'POST' })
    );
    await waitFor(() => expect(screen.getByText(/sent to the qp team/i)).toBeInTheDocument());
  });

  it('shows an error without sending an empty message', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(await screen.findByText(/describe what should change/i)).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalledWith(
      expect.stringContaining('/edit-requests'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('shows the server error message on a failed submit', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Fix it');

    (global.fetch as any).mockResolvedValueOnce(jsonResponse({ error: 'Too late' }, false));
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(await screen.findByText('Too late')).toBeInTheDocument();
  });

  it('closes and resets the dialog on Cancel, leaving the form empty on reopen', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Draft message');
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(screen.queryByLabelText(/what should change/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    expect(screen.getByLabelText(/what should change/i)).toHaveValue('');
  });

  it('falls back to a generic message when the error response has no JSON body', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Fix it');

    (global.fetch as any).mockResolvedValueOnce({ ok: false, json: () => Promise.reject(new Error('bad json')) });
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(await screen.findByText(/failed to send the edit request/i)).toBeInTheDocument();
  });

  it('shows a generic error when the request itself throws', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Fix it');

    (global.fetch as any).mockRejectedValueOnce(new Error('network down'));
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(await screen.findByText('network down')).toBeInTheDocument();
  });

  it('shows a generic message when the request throws a non-Error', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Fix it');

    (global.fetch as any).mockRejectedValueOnce('offline');
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    expect(await screen.findByText(/failed to send the edit request/i)).toBeInTheDocument();
  });

  it('closes the dialog from the Close button once sent', async () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'submitted' }} />);

    await userEvent.click(screen.getByRole('button', { name: /request an edit/i }));
    await userEvent.type(screen.getByLabelText(/what should change/i), 'Fix it');
    (global.fetch as any).mockResolvedValueOnce(jsonResponse({ id: 'r1', status: 'pending' }, true));
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    const closeButtons = await screen.findAllByRole('button', { name: /^close$/i });
    await userEvent.click(closeButtons[0]);
    expect(screen.queryByText(/sent to the qp team/i)).not.toBeInTheDocument();
  });
});
