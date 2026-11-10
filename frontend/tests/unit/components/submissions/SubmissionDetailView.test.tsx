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
    expect(screen.getByText('BS-ABC12345')).toBeInTheDocument();
    expect(screen.queryByText(/review/i)).not.toBeInTheDocument();
  });

  it('links the PDF download at the customer-scoped route', () => {
    render(<SubmissionDetailView submission={submission} />);
    expect(screen.getByRole('link', { name: /download pdf/i })).toHaveAttribute(
      'href',
      '/api/submissions/mine/BS-ABC12345/pdf'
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

  it('shows an error when reuse fails', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false });
    render(<SubmissionDetailView submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: /reuse/i }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
