// Closing the submission edit dialog and the status colour mapping (#10).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionEditDialog, getStatusColor } from '@/components/admin/SubmissionEditDialog';
import type { SubmissionWithUser } from '@/lib/submissions/types';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

const submission: SubmissionWithUser = {
  id: 'sub-1',
  user_id: 'user-1',
  form_id: null,
  form_schema_id: 'form-1',
  status: 'submitted',
  form_data: {},
  review_notes: null,
  reviewed_by: null,
  version: 3,
  itar_controlled: false,
  created_at: 't',
  updated_at: 't',
  user_email: 'client@example.com',
  user_role: 'client',
};

describe('SubmissionEditDialog close', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls onClose from the Close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={onClose} onUpdated={vi.fn()} />);

    // The header X and the footer Close button both close the dialog.
    for (const button of screen.getAllByRole('button', { name: /^close$/i })) {
      await user.click(button);
    }

    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when the dialog is dismissed with Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<SubmissionEditDialog submission={submission} onClose={onClose} onUpdated={vi.fn()} />);

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });
});

describe('getStatusColor', () => {
  it.each([
    ['draft', 'bg-gray-100'],
    ['submitted', 'bg-blue-100'],
    ['under_review', 'bg-yellow-100'],
    ['approved', 'bg-green-100'],
    ['rejected', 'bg-red-100'],
  ])('maps %s to a %s background', (status, klass) => {
    expect(getStatusColor(status as any)).toContain(klass);
  });

  it('falls back to grey for an unknown status', () => {
    expect(getStatusColor('mystery' as any)).toBe('bg-gray-100 text-gray-800');
  });
});

describe('SubmissionEditDialog form data', () => {
  it('shows an error when a controlled submission cannot be loaded', async () => {
    const { authFetch } = await import('@/lib/db/authFetch');
    vi.mocked(authFetch).mockResolvedValue({ ok: false, status: 403, json: async () => ({}) } as any);

    render(
      <SubmissionEditDialog
        submission={{ ...submission, itar_controlled: true }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load submission');
  });
});
