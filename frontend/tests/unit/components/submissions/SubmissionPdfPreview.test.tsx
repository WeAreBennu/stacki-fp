import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { SubmissionPdfPreview } from '@/components/submissions/SubmissionPdfPreview';

global.fetch = vi.fn();

const submission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  form_id: null,
  form_schema_id: 'schema-1',
  reference: 'BS-ABC12345',
  status: 'approved' as const,
  form_data: { field_one: 'alpha' },
  version: 1,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-16T10:00:00Z',
};

describe('SubmissionPdfPreview', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches the same section data the real PDF prints, scoped by reference', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        documentNumber: 'FM-1234',
        documentRevision: 'B',
        submittedAt: '2026-09-15T10:00:00Z',
        sections: [{ title: 'Back grinding', fields: [{ label: 'Final thickness', value: { value: 100, unit: 'um' } }] }],
      }),
    });

    render(<SubmissionPdfPreview submission={submission} />);

    await waitFor(() => expect(screen.getByText('Back grinding')).toBeInTheDocument());
    expect((global.fetch as any).mock.calls[0][0]).toBe('/api/submissions/mine/BS-ABC12345/sections');
    expect(screen.getByText('Final thickness')).toBeInTheDocument();
    expect(screen.getByText('100 µm')).toBeInTheDocument();
    expect(screen.getByText(/Doc FM-1234/)).toBeInTheDocument();
    expect(screen.getByText(/Rev B/)).toBeInTheDocument();
  });

  it('labels a repeated section by its group, like the PDF does', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        documentNumber: null,
        documentRevision: null,
        submittedAt: submission.created_at,
        sections: [{ title: 'Die attach', group: 'Assembly 1', fields: [{ label: 'Adhesive', value: 'Epoxy A' }] }],
      }),
    });

    render(<SubmissionPdfPreview submission={submission} />);
    await waitFor(() => expect(screen.getByText('Assembly 1: Die attach')).toBeInTheDocument());
  });

  it('shows a placeholder when there are no sections', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ documentNumber: null, documentRevision: null, submittedAt: submission.created_at, sections: [] }),
    });

    render(<SubmissionPdfPreview submission={submission} />);
    await waitFor(() => expect(screen.getByText(/no fields on this submission/i)).toBeInTheDocument());
  });

  it('falls back gracefully when the preview data cannot be loaded', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false });

    render(<SubmissionPdfPreview submission={submission} />);
    await waitFor(() => expect(screen.getByText(/couldn.t load the full preview/i)).toBeInTheDocument());
  });

  it('does not update state after unmounting while the request is still in flight', async () => {
    let resolveFetch: (v: any) => void;
    (global.fetch as any).mockReturnValue(new Promise((resolve) => { resolveFetch = resolve; }));

    const { unmount } = render(<SubmissionPdfPreview submission={submission} />);
    unmount();

    await act(async () => {
      resolveFetch!({
        ok: true,
        json: async () => ({ documentNumber: null, documentRevision: null, submittedAt: submission.created_at, sections: [] }),
      });
    });
  });

  it('does not update state after unmounting when the request fails', async () => {
    let rejectFetch: (e: any) => void;
    (global.fetch as any).mockReturnValue(new Promise((_resolve, reject) => { rejectFetch = reject; }));

    const { unmount } = render(<SubmissionPdfPreview submission={submission} />);
    unmount();

    await act(async () => {
      rejectFetch!(new Error('boom'));
    });
  });
});
