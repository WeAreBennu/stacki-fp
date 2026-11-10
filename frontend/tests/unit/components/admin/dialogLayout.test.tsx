// Wide admin dialogs must override the base DialogContent's sm:max-w-md cap
// (an unprefixed max-w-* loses to it above the sm breakpoint), and long
// values like storage paths must wrap instead of widening the dialog grid.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const dialogContent = () => document.querySelector('[data-slot="dialog-content"]') as HTMLElement;

const submission: SubmissionWithUser = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-TEST0001',
  form_id: null,
  form_schema_id: 'form-1',
  status: 'submitted',
  form_data: { step_files: { file_field: { path: 'a'.repeat(200) } } },
  review_notes: null,
  reviewed_by: null,
  version: 1,
  created_at: '2026-09-23T00:00:00Z',
  updated_at: '2026-09-23T00:00:00Z',
  user_email: 'client@example.com',
  user_role: 'client',
};

describe('admin dialog layout', () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        versions: [],
        logs: [{
          id: '1', user_id: 'u', user_email: 'admin@example.com', user_role: 'admin',
          action: 'UPDATE', resource_type: 'submission', resource_id: 'r-1',
          old_data: null, new_data: { form_data: { path: 'a'.repeat(200) } }, created_at: '2026-09-23T00:00:00Z',
        }],
        total: 1, page: 1, limit: 50, totalPages: 1,
      }),
    });
  });

  it('submission dialog is wide above the sm breakpoint and wraps long values', async () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await waitFor(() => expect(dialogContent()).toBeInTheDocument());
    expect(dialogContent().className).toContain('sm:max-w-4xl');
    expect(dialogContent().querySelector('pre')!.className).toContain('whitespace-pre-wrap');
    expect(dialogContent().querySelector('.min-w-0')).not.toBeNull();
  });

  it('audit details dialog is wide above the sm breakpoint and wraps long values', async () => {
    render(<AuditLogViewer />);
    await userEvent.click(await screen.findByRole('button', { name: /view details/i }));

    await waitFor(() => expect(dialogContent()).toBeInTheDocument());
    expect(dialogContent().className).toContain('sm:max-w-4xl');
    expect(dialogContent().querySelector('pre')!.className).toContain('whitespace-pre-wrap');
    expect(dialogContent().querySelector('.min-w-0')).not.toBeNull();
  });
});
