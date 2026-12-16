import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionDetailView } from '@/components/submissions/SubmissionDetailView';
import { waferPrep } from '@/lib/flows/modules/waferPrep';

global.fetch = vi.fn();

const baseSubmission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  form_id: null,
  form_schema_id: 'schema-1',
  reference: 'BS-WAFER01',
  status: 'submitted' as const,
  version: 1,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-16T10:00:00Z',
};

describe('Issue #274: allow adding Wafer IDs later when No was selected', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ editRequests: [], sections: [] }),
    });
  });

  it('explains on ids_known that Wafer IDs can be added after submission', () => {
    const idsStep = waferPrep.steps.find((s) => s.id === 'ids')!;
    const idsKnown = idsStep.fields.find((f) => f.id === 'ids_known')!;
    expect(idsKnown.helpText).toMatch(/after submission/i);
  });

  it('offers an Add Wafer IDs action on submitted sheets where ids_known is no', async () => {
    render(
      <SubmissionDetailView
        submission={{
          ...baseSubmission,
          form_data: { waferPrep: { ids: { ids_known: 'no' } } },
        }}
      />,
    );

    const addBtn = screen.getByRole('button', { name: /add wafer ids/i });
    expect(addBtn).toBeInTheDocument();

    await userEvent.click(addBtn);
    const textarea = screen.getByLabelText(/what should change/i) as HTMLTextAreaElement;
    expect(textarea.value).toContain('Add Wafer IDs');
  });

  it('does not show the Add Wafer IDs callout when ids_known is yes or not present', () => {
    render(
      <SubmissionDetailView
        submission={{
          ...baseSubmission,
          form_data: { waferPrep: { ids: { ids_known: 'yes' } } },
        }}
      />,
    );

    expect(screen.queryByRole('button', { name: /add wafer ids/i })).not.toBeInTheDocument();
  });
});
