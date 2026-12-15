// Closing the submission edit dialog (#10).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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
  form_data: {},
  review_notes: null,
  reviewed_by: null,
  version: 3,
  created_at: 't',
  updated_at: 't',
  user_email: 'client@example.com',
  user_role: 'client',
};

describe('SubmissionEditDialog close', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);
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

