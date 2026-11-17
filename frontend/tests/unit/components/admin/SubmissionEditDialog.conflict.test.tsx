// Conflict resolution for the submission edit dialog (#10): when another
// editor saved first (409), the user can reload the latest version, overwrite
// it with their own changes, or keep editing without saving.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import type { SubmissionWithUser } from '@/lib/submissions/types';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';

const submission: SubmissionWithUser = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-TEST0001',
  form_id: null,
  form_schema_id: 'form-1',
  status: 'submitted',
  form_data: { width: 10 },
  review_notes: null,
  reviewed_by: null,
  version: 3,
  created_at: 't',
  updated_at: 't',
  user_email: 'client@example.com',
  user_role: 'client',
};

const latest: SubmissionWithUser = {
  ...submission,
  status: 'rejected',
  review_notes: 'Missing drawings',
  version: 5,
};

const conflictResponse = {
  ok: false,
  status: 409,
  json: async () => ({ error: 'Submission has been modified since you loaded it', current: latest }),
} as any;

const okResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as any;

async function editAndSave(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText(/status/i), 'approved');
  await user.type(screen.getByLabelText(/reason for this edit/i), 'Reviewed');
  await user.click(screen.getByRole('button', { name: /^save$/i }));
}

describe('SubmissionEditDialog conflict resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('offers reload, overwrite and keep-editing options on a 409', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue(conflictResponse);
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await editAndSave(user);

    expect(await screen.findByRole('button', { name: /reload latest version/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /overwrite with my changes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep editing/i })).toBeInTheDocument();
  });

  it('reload replaces the form with the latest version and clears the conflict', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValueOnce(conflictResponse);
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /reload latest version/i }));

    expect(screen.getByLabelText(/status/i)).toHaveValue('rejected');
    expect(screen.getByLabelText(/review notes/i)).toHaveValue('Missing drawings');
    expect(screen.queryByRole('button', { name: /reload latest version/i })).not.toBeInTheDocument();
  });

  it('after reload, saving uses the latest version number', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch)
      .mockResolvedValueOnce(conflictResponse)
      .mockResolvedValueOnce(okResponse({ ...latest, version: 6 }));
    const onUpdated = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={onUpdated} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /reload latest version/i }));
    await user.type(screen.getByLabelText(/reason for this edit/i), 'Follow-up');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
    const body = JSON.parse(vi.mocked(authFetch).mock.calls[1][1]!.body as string);
    expect(body.expected_version).toBe(5);
  });

  it('overwrite re-sends the user changes against the latest version and succeeds', async () => {
    const user = userEvent.setup();
    const saved = { ...latest, status: 'approved', version: 6 };
    vi.mocked(authFetch)
      .mockResolvedValueOnce(conflictResponse)
      .mockResolvedValueOnce(okResponse(saved));
    const onUpdated = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={onUpdated} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /overwrite with my changes/i }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(saved));
    const body = JSON.parse(vi.mocked(authFetch).mock.calls[1][1]!.body as string);
    expect(body).toEqual({
      status: 'approved',
      review_notes: '',
      edit_reason: 'Reviewed',
      expected_version: 5,
    });
  });

  it('overwrite that conflicts again shows the newer version', async () => {
    const user = userEvent.setup();
    const newer = { ...latest, status: 'under_review', version: 7 };
    vi.mocked(authFetch)
      .mockResolvedValueOnce(conflictResponse)
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Submission has been modified since you loaded it', current: newer }),
      } as any);
    const onUpdated = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={onUpdated} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /overwrite with my changes/i }));

    expect(await screen.findByText(/latest version \(v7\)/i)).toBeInTheDocument();
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('reports the latest row to onConflict when a save conflicts', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValueOnce(conflictResponse);
    const onConflict = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} onConflict={onConflict} />);

    await editAndSave(user);

    await waitFor(() => expect(onConflict).toHaveBeenCalledWith(latest));
  });

  it('keep editing dismisses the conflict without sending anything', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValueOnce(conflictResponse);
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /keep editing/i }));

    expect(screen.queryByRole('button', { name: /keep editing/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/status/i)).toHaveValue('approved');
    expect(authFetch).toHaveBeenCalledTimes(1);
  });

  it('shows an error and keeps the conflict options when the overwrite fails outright', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch)
      .mockResolvedValueOnce(conflictResponse)
      .mockRejectedValueOnce(new Error('Network down'));
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await editAndSave(user);
    await user.click(await screen.findByRole('button', { name: /overwrite with my changes/i }));

    expect(await screen.findByText(/network down/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reload latest version/i })).toBeInTheDocument();
  });
});
