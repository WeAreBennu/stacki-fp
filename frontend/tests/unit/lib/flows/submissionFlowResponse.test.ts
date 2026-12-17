import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import type { SubmissionWithUser } from '@/lib/submissions/types';

vi.mock('@/lib/flows/flowService', () => ({
  getFlowForm: vi.fn(),
  loadPinnedModules: vi.fn(),
}));
vi.mock('@/lib/submissions/staffFlowEdit', () => ({
  staffEditModules: vi.fn((m) => m),
}));
vi.mock('@/lib/flows/migrateFlowAnswers', () => ({
  migrateFlowAnswers: vi.fn((data) => data),
}));

import { loadSubmissionFlowResponse } from '@/lib/flows/submissionFlowResponse';
import { getFlowForm, loadPinnedModules } from '@/lib/flows/flowService';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';

const baseSubmission: SubmissionWithUser = {
  id: 'sub-1',
  user_id: 'u-1',
  reference: 'BS-ABC123',
  form_id: 'form-1',
  form_schema_id: 'schema-1',
  status: 'submitted',
  form_data: { services: { waferPrep: true }, builds: [], header: {}, ending: {} },
  review_notes: null,
  reviewed_by: null,
  version: 2,
  module_revisions: { header: 3, ending: 1 },
  flow_version: 2,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
  user_email: 'client@example.com',
  user_role: 'client',
};

describe('loadSubmissionFlowResponse', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 when the submission has no pinned module revisions', async () => {
    const response = await loadSubmissionFlowResponse({ ...baseSubmission, module_revisions: null });
    expect(response.status).toBe(404);
  });

  it('returns pinned modules and migrated answers for a flow submission', async () => {
    const modules = { header: { slug: 'header', name: 'Header', revision: 3, steps: [] } };
    vi.mocked(loadPinnedModules).mockResolvedValue(modules as any);
    vi.mocked(getFlowForm).mockResolvedValue({ id: 'flow-1', name: 'QP Build Sheet' } as any);

    const response = await loadSubmissionFlowResponse(baseSubmission);

    expect(response.status).toBe(200);
    expect(loadPinnedModules).toHaveBeenCalledWith({ header: 3, ending: 1 });
    expect(migrateFlowAnswers).toHaveBeenCalledWith(baseSubmission.form_data, 2);
    expect(await response.json()).toEqual({
      formId: 'form-1',
      name: 'QP Build Sheet',
      modules,
      pins: { header: 3, ending: 1 },
      answers: baseSubmission.form_data,
      position: null,
    });
  });

  it('falls back to default form id, name, and flow version when absent', async () => {
    vi.mocked(loadPinnedModules).mockResolvedValue({} as any);
    vi.mocked(getFlowForm).mockResolvedValue(null);

    const response = await loadSubmissionFlowResponse({
      ...baseSubmission,
      form_id: null,
      form_schema_id: null,
      flow_version: null,
    });

    expect(response.status).toBe(200);
    expect(migrateFlowAnswers).toHaveBeenCalledWith(baseSubmission.form_data, 1);
    expect(await response.json()).toMatchObject({ formId: 'build-sheet', name: 'Build sheet' });
  });

  it('returns 409 when a pinned module revision is missing', async () => {
    vi.mocked(loadPinnedModules).mockRejectedValue(new MissingRevisionError('header', 3));

    const response = await loadSubmissionFlowResponse(baseSubmission);
    expect(response.status).toBe(409);
  });
});
