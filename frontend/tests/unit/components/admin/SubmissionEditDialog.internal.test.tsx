// #121: the dialog shows the internal (QP only) fields once the detail loads them.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const internal = {
  data: {}, version: 0,
  sections: [{ path: 'start', title: 'Start', steps: [{ id: 'qp', title: 'QP', fields: [{ id: 'signed_by', type: 'text', label: 'Signed by' }] }] }],
};

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(async (url: string) => ({
    ok: true,
    status: 200,
    json: async () => (url.endsWith('/versions') ? [] : { internal, flow_sections: [] }),
  })),
}));

const submission = {
  id: '11abd89a-1234-4cde-8f00-000000000001', user_id: 'u', reference: 'BS-1', form_id: null, form_schema_id: null,
  status: 'submitted', form_data: {}, review_notes: null, reviewed_by: null, version: 1,
  created_at: '2026-11-18T00:00:00Z', updated_at: 't', user_email: 'c@x.com', user_role: 'client',
  module_revisions: { 'shared-start': 1 },
} as unknown as SubmissionWithUser;

describe('SubmissionEditDialog internal fields', () => {
  it('shows the internal fields editor for a build sheet with internal fields', async () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);
    expect(await screen.findByRole('heading', { name: 'Internal fields (QP only)' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Signed by' })).toBeInTheDocument();
  });
});
