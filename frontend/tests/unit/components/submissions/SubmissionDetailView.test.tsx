// Unit tests for the read-only customer submission detail view (issue #13):
// it never renders review_notes/reviewed_by/version history (there is no
// prop for them), the PDF link points at the customer-scoped route, and
// Reuse posts to the reuse endpoint and navigates to the new draft's form.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionDetailView } from '@/components/submissions/SubmissionDetailView';

global.fetch = vi.fn();

const submission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  form_id: null,
  form_schema_id: 'schema-1',
  reference: 'BS-ABC12345',
  status: 'approved' as const,
  form_data: { field1: 'value1' },
  version: 1,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-16T10:00:00Z',
};

describe('SubmissionDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete (window as any).location;
    (window as any).location = { href: '' };
  });

  it('renders the reference and status, with no review fields anywhere', () => {
    render(<SubmissionDetailView submission={submission} />);
    expect(screen.getAllByText('BS-ABC12345').length).toBeGreaterThan(0);
    expect(screen.queryByText(/review notes|reviewed by/i)).not.toBeInTheDocument();
  });

  it('renders a styled CSS preview of the submitted data instead of raw JSON', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        documentNumber: null,
        documentRevision: null,
        submittedAt: submission.created_at,
        sections: [{ title: 'Submitted data', fields: [{ label: 'Field1', value: 'value1' }] }],
      }),
    });

    render(<SubmissionDetailView submission={submission} />);
    await waitFor(() => expect(screen.getByText('Field1')).toBeInTheDocument());
    expect(screen.getByText('value1')).toBeInTheDocument();
  });

  it('opens the PDF in a new tab from the customer-scoped route, instead of forcing a download', async () => {
    const tab = { location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockImplementation(() => tab as unknown as Window);
    (global.fetch as any).mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-disposition': 'attachment; filename="BS-ABC12345.pdf"' }),
      blob: async () => new Blob(['%PDF-'], { type: 'application/pdf' }),
    });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:mock'), revokeObjectURL: vi.fn() }));

    render(<SubmissionDetailView submission={submission} />);
    await userEvent.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/mine/BS-ABC12345/pdf',
      expect.anything()
    );
    await waitFor(() => expect(tab.location.href).toBe('blob:mock'));
  });

  it('shows the route error when the PDF download fails', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Could not generate the PDF for this submission.' }),
    });

    render(<SubmissionDetailView submission={submission} />);
    await userEvent.click(screen.getByRole('button', { name: /download pdf/i }));

    await waitFor(() =>
      expect(screen.getByText('Could not generate the PDF for this submission.')).toBeInTheDocument()
    );
  });

  it('reuse posts to the reuse endpoint and navigates to the new draft form', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ formSlug: 'back-grinding' }) });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /reuse/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/mine/BS-ABC12345/reuse',
      expect.objectContaining({ method: 'POST' })
    ));
    await waitFor(() => expect(window.location.href).toBe('/forms/back-grinding'));
  });

  it('reuse without a returned formSlug falls back to the forms list', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({}) });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /reuse/i }));

    await waitFor(() => expect(window.location.href).toBe('/forms'));
  });

  it('shows a generic message when reuse throws something other than an Error', async () => {
    (global.fetch as any).mockRejectedValue('network down');
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /reuse/i }));

    await waitFor(() => expect(screen.getByText('Failed to create a new draft')).toBeInTheDocument());
  });

  it('shows an error when reuse fails', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /reuse/i }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
