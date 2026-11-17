// The facts block at the top of the submission edit dialog.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import type { SubmissionWithUser } from '@/lib/submissions/types';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(() => new Promise(() => {})),
}));

const submission: SubmissionWithUser = {
  id: '11abd89a-1234-4cde-8f00-000000000001',
  user_id: 'user-1',
  reference: 'BS-TEST0001',
  form_id: null,
  form_schema_id: 'form-1',
  status: 'under_review',
  form_data: {},
  review_notes: null,
  reviewed_by: null,
  document_number: 'FM-046',
  document_revision: 'B',
  version: 3,
  created_at: new Date(2026, 9, 21, 15, 7).toISOString(),
  updated_at: 't',
  user_email: 'client@example.com',
  user_role: 'client',
};

const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling;

describe('SubmissionEditDialog facts', () => {
  it('shows the full ID, client, received time, document, version and current status', () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    expect(fact('ID')).toHaveTextContent(submission.id);
    expect(fact('Client')).toHaveTextContent('client@example.com');
    expect(fact('Received')).toHaveTextContent('2026-10-21 15:07');
    expect(fact('Document')).toHaveTextContent('FM-046 Rev B');
    expect(fact('Version')).toHaveTextContent('3');
    expect(within(fact('Current status') as HTMLElement).getByText('Under review')).toBeInTheDocument();
  });

  it('labels the dialog "Submission details" and shows the short ID above the title', () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    const dialog = screen.getByRole('dialog', { name: 'Submission details' });
    expect(within(dialog).getByText('11abd89a')).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Form data' })).toBeInTheDocument();
  });

  it('offers every status by its readable name', () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    const options = within(screen.getByLabelText('Status')).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Draft', 'Submitted', 'Under review', 'Approved', 'Rejected']);
  });
});
