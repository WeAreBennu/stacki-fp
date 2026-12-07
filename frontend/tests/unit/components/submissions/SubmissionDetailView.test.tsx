// Unit tests for the read-only customer submission detail view (issue #13):
// it never renders review_notes/reviewed_by/version history (there is no
// prop for them), the PDF link points at the customer-scoped route, and
// Duplicate posts to the duplicate endpoint and navigates to the build sheet,
// asking first when it would replace a draft in progress.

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

  it('duplicate posts to the duplicate endpoint and navigates to the build sheet', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, status: 201, json: async () => ({ formSlug: 'build-sheet' }) });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(
      '/api/submissions/mine/BS-ABC12345/duplicate',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ replaceDraft: false }) })
    ));
    await waitFor(() => expect(window.location.href).toBe('/forms/build-sheet'));
  });

  it('asks before replacing a draft in progress, then retries with replaceDraft', async () => {
    (global.fetch as any).mockImplementation(async (url: string, init?: RequestInit) => {
      if (!url.endsWith('/duplicate')) return { ok: true, status: 200, json: async () => ({}) };
      return JSON.parse(String(init?.body)).replaceDraft
        ? { ok: true, status: 201, json: async () => ({ formSlug: 'build-sheet' }) }
        : { ok: false, status: 409, json: async () => ({ error: 'x', code: 'draft_exists' }) };
    });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));
    const dialog = await screen.findByRole('dialog', { name: /replace your draft/i });
    expect(dialog).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /replace draft/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenLastCalledWith(
      '/api/submissions/mine/BS-ABC12345/duplicate',
      expect.objectContaining({ body: JSON.stringify({ replaceDraft: true }) })
    ));
    await waitFor(() => expect(window.location.href).toBe('/forms/build-sheet'));
  });

  it('keeps the draft when the customer cancels the replace question', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false, status: 409, json: async () => ({ code: 'draft_exists' }) });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));
    await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', { name: /keep my draft/i }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const duplicateCalls = (global.fetch as any).mock.calls.filter(([url]: [string]) => url.endsWith('/duplicate'));
    expect(duplicateCalls).toHaveLength(1);
    expect(window.location.href).toBe('');
  });

  it('shows the server error when duplicate fails', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ error: 'Only a build sheet submission can be duplicated' }),
    });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Only a build sheet submission can be duplicated')
    );
  });

  it('falls back to a generic message when the failed response has no JSON body', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('no json'); } });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to create a new draft from this submission')
    );
  });

  it('shows a generic message when duplicate throws something other than an Error', async () => {
    (global.fetch as any).mockRejectedValue('network down');
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /duplicate/i }));

    await waitFor(() =>
      expect(screen.getByText('Failed to create a new draft from this submission')).toBeInTheDocument()
    );
  });
});
