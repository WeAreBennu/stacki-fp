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

describe('SubmissionEditDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The dialog also loads the submission's form schema in the background
    // (#251); tests that care about that response set their own mock below.
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);
  });

  it('shows the document number and revision when present', () => {
    render(
      <SubmissionEditDialog
        submission={{ ...submission, document_number: 'FM-1234', document_revision: 'B' }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );

    expect(screen.getByText('FM-1234 Rev B')).toBeInTheDocument();
  });

  it('shows a dash for the document when absent', () => {
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    expect(screen.getByText('Document')).toBeInTheDocument();
  });

  it('opens the customer and internal copy PDFs in a new tab through authFetch, with an ARIA label naming each copy', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-disposition': 'attachment; filename="build-sheet.pdf"' }),
      blob: async () => new Blob(['%PDF-']),
    } as any);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:mock'), revokeObjectURL: vi.fn() }));
    vi.spyOn(window, 'open').mockReturnValue({ location: { href: '' }, close: vi.fn() } as unknown as Window);

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Download PDF' }));
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/pdf');

    await user.click(screen.getByRole('button', { name: 'Download PDF (internal copy)' }));
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/pdf?copy=internal');
  });

  it('shows the route error instead of opening a new tab when the PDF download fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Could not generate the PDF for this submission.' }),
    } as any);
    vi.spyOn(window, 'open').mockReturnValue({ location: { href: '' }, close: vi.fn() } as unknown as Window);

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Download PDF' }));

    expect(await screen.findByText('Could not generate the PDF for this submission.')).toBeInTheDocument();
  });

  it('requires an edit reason before saving', async () => {
    const user = userEvent.setup();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(screen.getByText(/edit reason is required/i)).toBeInTheDocument();
    expect(authFetch).not.toHaveBeenCalledWith('/api/submissions/sub-1', expect.anything());
  });

  it('marks the reason field in error and names the problem next to it (QA-MAP:submission-errors)', async () => {
    const user = userEvent.setup();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.selectOptions(screen.getByLabelText('Status'), 'approved');
    await user.click(screen.getByRole('button', { name: /save/i }));

    const reason = screen.getByLabelText('Reason for this edit');
    expect(reason).toHaveAttribute('aria-invalid', 'true');
    expect(reason).toHaveAccessibleDescription(/required/i);
  });

  it('moves focus to the reason field when a save is blocked on it (QA-MAP:scroll-to-required)', async () => {
    const user = userEvent.setup();
    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.selectOptions(screen.getByLabelText('Status'), 'approved');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(screen.getByLabelText('Reason for this edit')).toHaveFocus();
  });

  it('sends the changed fields plus edit reason and the version it read', async () => {
    const user = userEvent.setup();
    const updated = { ...submission, status: 'approved', version: 4 };
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => updated } as any);
    const onUpdated = vi.fn();

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={onUpdated} />);

    await user.selectOptions(screen.getByLabelText(/status/i), 'approved');
    await user.type(screen.getByLabelText(/reason for this edit/i), 'Reviewed and approved');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(updated));

    const call = vi.mocked(authFetch).mock.calls.find(([url]) => url === '/api/submissions/sub-1');
    const [url, options] = call!;
    expect(url).toBe('/api/submissions/sub-1');
    const body = JSON.parse(options!.body as string);
    expect(body).toEqual({
      status: 'approved',
      edit_reason: 'Reviewed and approved',
      expected_version: 3,
    });
  });

  it('shows a conflict message and the latest data on a 409', async () => {
    const user = userEvent.setup();
    const latest = { ...submission, status: 'rejected', version: 5 };
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'Submission has been modified since you loaded it', current: latest }),
    } as any);

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.selectOptions(screen.getByLabelText(/status/i), 'approved');
    await user.type(screen.getByLabelText(/reason for this edit/i), 'Reviewed');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(screen.getByText(/modified since you loaded it/i)).toBeInTheDocument()
    );
    expect(screen.getByText(/status: rejected/i)).toBeInTheDocument();
  });

  it('prefills and focuses the edit reason from an approved edit request (#251)', async () => {
    const user = userEvent.setup();
    const approvedRequest = {
      id: 'req-1',
      submission_id: 'sub-1',
      requested_by: 'user-1',
      message: 'Please widen the street',
      status: 'approved',
      resolved_by: 'admin-1',
      resolution_note: null,
      created_at: '2026-01-01T00:00:00.000Z',
      resolved_at: '2026-01-02T00:00:00.000Z',
    };
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => [approvedRequest] } as any);

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /show edit requests/i }));
    await user.click(await screen.findByRole('button', { name: 'Use for edit' }));

    const reason = screen.getByLabelText('Reason for this edit') as HTMLTextAreaElement;
    expect(reason.value).toContain('Please widen the street');
    expect(reason).toHaveFocus();
  });

  it('shows a generic error on other failures', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'An unexpected error occurred. Please try again.' }),
    } as any);

    render(<SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />);

    await user.type(screen.getByLabelText(/reason for this edit/i), 'Reviewed');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(screen.getByText(/unexpected error occurred/i)).toBeInTheDocument()
    );
  });

  it('shows a read-only view without edit controls or PDF buttons for a live draft', () => {
    const draft: SubmissionWithUser = {
      ...submission,
      id: 'draft-1',
      status: 'draft',
      is_live_draft: true,
      version: 0,
      reference: '',
    };

    render(<SubmissionEditDialog submission={draft} onClose={vi.fn()} onUpdated={vi.fn()} />);

    expect(screen.getByText(/still a draft/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/reason for this edit/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /edit form/i })).not.toBeInTheDocument();
  });

  it('auto-expands edit requests and shows the client message when a request is pending', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'r1',
          submission_id: 'sub-1',
          requested_by: 'user-1',
          message: 'Please update the wafer size to 300mm',
          status: 'pending',
          resolved_by: null,
          resolution_note: null,
          created_at: '2026-09-15T10:00:00Z',
          resolved_at: null,
        },
      ],
    } as any);

    render(
      <SubmissionEditDialog
        submission={{ ...submission, pending_edit_request: true }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );

    expect(await screen.findByText('Please update the wafer size to 300mm')).toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/edit-requests');
  });

  it('links to the editable submitted form for non-draft flow submissions only', () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false, json: async () => ({}) } as any);
    const { rerender } = render(
      <SubmissionEditDialog submission={submission} onClose={vi.fn()} onUpdated={vi.fn()} />
    );
    expect(screen.queryByRole('link', { name: /edit form/i })).not.toBeInTheDocument();

    rerender(
      <SubmissionEditDialog
        submission={{ ...submission, module_revisions: { header: 1 } }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );
    expect(screen.getByRole('link', { name: /edit form/i })).toHaveAttribute(
      'href',
      '/admin/submissions/BS-TEST0001/edit'
    );
  });
});
