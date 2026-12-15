// Unit tests for the admin edit-requests panel (issue #88).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditRequestsPanel } from '@/components/admin/EditRequestsPanel';

global.fetch = vi.fn();

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: () => Promise.resolve(body) };
}

const pendingRequest = {
  id: 'r1',
  submission_id: 's1',
  requested_by: 'u1',
  message: 'Please fix the width',
  status: 'pending',
  resolved_by: null,
  resolution_note: null,
  created_at: '2026-09-15T10:00:00Z',
  resolved_at: null,
};

describe('EditRequestsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the pending count and loads requests once expanded', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse([pendingRequest]));
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    expect(await screen.findByText('Please fix the width')).toBeInTheDocument();
    expect(screen.getByText(/1 pending/i)).toBeInTheDocument();
  });

  it('approves a request and reloads the list', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockResolvedValueOnce(jsonResponse({ ...pendingRequest, status: 'approved' }))
      .mockResolvedValueOnce(jsonResponse([{ ...pendingRequest, status: 'approved' }]));

    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /approve/i }));

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/s1/edit-requests/r1',
      expect.objectContaining({ method: 'PATCH' })
    );
    await waitFor(() => expect(screen.getByText('approved')).toBeInTheDocument());
  });

  it('declines a request', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockResolvedValueOnce(jsonResponse({ ...pendingRequest, status: 'declined' }))
      .mockResolvedValueOnce(jsonResponse([{ ...pendingRequest, status: 'declined' }]));

    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /decline/i }));

    await waitFor(() => expect(screen.getByText('declined')).toBeInTheDocument());
  });

  it('shows an error when the list fails to load', async () => {
    (global.fetch as any).mockRejectedValue(new Error('offline'));
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('offline');
  });

  it('shows an error when resolving fails', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockRejectedValueOnce(new Error('offline'));

    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /approve/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('offline');
  });

  it('shows an error when the list responds not-ok', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse(null, false));
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load edit requests/i);
  });

  it('shows an error when resolving responds not-ok', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockResolvedValueOnce(jsonResponse(null, false));

    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /approve/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to resolve the edit request/i);
  });

  it('shows a generic message when the list fails with a non-Error', async () => {
    (global.fetch as any).mockRejectedValue('offline');
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load edit requests/i);
  });

  it('shows a generic message when resolving fails with a non-Error', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockRejectedValueOnce('offline');

    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /approve/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to resolve the edit request/i);
  });

  it('offers "Use for edit" on an approved request and reports it to the caller (#251)', async () => {
    const approvedRequest = { ...pendingRequest, status: 'approved' };
    (global.fetch as any).mockResolvedValue(jsonResponse([approvedRequest]));
    const onUseForEdit = vi.fn();
    render(<EditRequestsPanel submissionId="s1" onUseForEdit={onUseForEdit} />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    await userEvent.click(screen.getByRole('button', { name: /use for edit/i }));
    expect(onUseForEdit).toHaveBeenCalledWith(approvedRequest);
  });

  it('does not offer "Use for edit" without a handler, or for a pending/declined request', async () => {
    const approvedRequest = { ...pendingRequest, status: 'approved' };
    (global.fetch as any).mockResolvedValue(jsonResponse([approvedRequest]));
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await screen.findByText('Please fix the width');

    expect(screen.queryByRole('button', { name: /use for edit/i })).not.toBeInTheDocument();
  });

  it('shows no pending count and an empty message with no requests', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse([]));
    render(<EditRequestsPanel submissionId="s1" />);

    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    expect(await screen.findByText(/no edit requests yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/pending\)/i)).not.toBeInTheDocument();
  });

  it.each([
    ['Approve', 'approved'],
    ['Decline', 'declined'],
  ])('%s sends the note with the decision and shows it afterwards (#251)', async (button, status) => {
    const resolved = { ...pendingRequest, status, resolution_note: 'Width is now 5 mm' };
    (global.fetch as any)
      .mockResolvedValueOnce(jsonResponse([pendingRequest]))
      .mockResolvedValueOnce(jsonResponse(resolved))
      .mockResolvedValueOnce(jsonResponse([resolved]));
    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));

    const note = await screen.findByLabelText('Note to the client (optional)');
    expect(note).toHaveAttribute('maxlength', '2000');
    await userEvent.type(note, '  Width is now 5 mm ');
    await userEvent.click(screen.getByRole('button', { name: button }));

    expect(JSON.parse((global.fetch as any).mock.calls[1][1].body)).toEqual({ status, resolution_note: 'Width is now 5 mm' });
    expect(await screen.findByText('Width is now 5 mm')).toBeInTheDocument();
  });

  it('sends no note when it is left blank', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse([pendingRequest]));
    render(<EditRequestsPanel submissionId="s1" />);
    await userEvent.click(screen.getByRole('button', { name: /show edit requests/i }));
    await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(JSON.parse((global.fetch as any).mock.calls[1][1].body)).toEqual({ status: 'approved' });
  });
});
