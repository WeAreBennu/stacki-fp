import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowBackendContext, type FlowBackend, type FlowLoad } from '@/components/flows/flowBackend';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { SubmissionDetailView } from '@/components/submissions/SubmissionDetailView';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { CustomerSubmission } from '@/lib/submissions/types';
import { filledBuild, filledOrder } from '../../lib/flows/qpSheets/sheetFixtures';

vi.mock('@/components/submissions/useSubmissionPdfOpen', () => ({
  useSubmissionPdfOpen: () => ({ open: vi.fn(), opening: false, error: null }),
}));
vi.mock('@/components/submissions/SubmissionPdfPreview', () => ({
  SubmissionPdfPreview: () => <div data-testid="pdf-preview" />,
}));
vi.mock('@/components/submissions/MyEditRequestsList', () => ({
  MyEditRequestsList: () => <div data-testid="edit-requests" />,
}));

const baseSubmission: CustomerSubmission = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-2026-0001',
  form_id: 'form-1',
  form_schema_id: 'schema-1',
  document_number: 'FM013',
  document_revision: 'A',
  status: 'submitted',
  form_data: {},
  version: 1,
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '2026-12-10T10:00:00Z',
};

describe('QA Batch 4 (#262): clarify post-submission viewing and editing', () => {
  it('shows a link to Submission History and explains how to request edits after submitting a build sheet', async () => {
    const order = filledOrder(filledBuild('standard', 'waffle_pack'));
    const load: FlowLoad = {
      formId: 'build-sheet',
      name: 'Build sheet',
      modules: Object.fromEntries(
        BUILD_SHEET_MODULES.map((m) => [m.slug, { slug: m.slug, name: m.name, revision: 1, steps: m.steps }]),
      ),
      pins: {},
      answers: order,
      position: { section: 'ending', step: 0 },
    };
    const backend: FlowBackend = {
      load: vi.fn().mockResolvedValue({ state: 'ready', data: load }),
      saveDraft: vi.fn().mockResolvedValue(undefined),
      submit: vi.fn().mockResolvedValue({ ok: true }),
      uploadFiles: vi.fn().mockResolvedValue([]),
    };

    render(
      <FlowBackendContext.Provider value={backend}>
        <FlowRunner onDraftSaved={vi.fn()} />
      </FlowBackendContext.Provider>,
    );

    const submitBtn = await screen.findByRole('button', { name: 'Submit' });
    await userEvent.click(submitBtn);

    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /view my submissions/i });
    expect(link).toHaveAttribute('href', '/submissions');
    expect(screen.getByText(/Request an edit/i)).toBeInTheDocument();
  });

  it('shows a Back to submissions link and explains the locked/request-edit flow on submitted build sheets', () => {
    render(<SubmissionDetailView submission={baseSubmission} />);

    const backLink = screen.getByRole('link', { name: /back to submissions/i });
    expect(backLink).toHaveAttribute('href', '/submissions');
    expect(screen.getByText(/locked for review/i)).toBeInTheDocument();
    expect(screen.getByText(/Use Request an edit to ask the QP team for changes/i)).toBeInTheDocument();
  });

  it('explains that non-submitted build sheets are locked and can be duplicated', () => {
    render(<SubmissionDetailView submission={{ ...baseSubmission, status: 'approved' }} />);

    expect(screen.getByText(/can no longer be edited/i)).toBeInTheDocument();
    expect(screen.getByText(/Duplicate it to start a new build sheet/i)).toBeInTheDocument();
  });
});
