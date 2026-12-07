// Duplicate a past build sheet: the response writes a fresh flow draft from
// the submission's answers only, pinned to the latest modules.
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ service: true })) }));
vi.mock('@/lib/flows/companyGuard', () => ({ companyRefusal: vi.fn() }));
vi.mock('@/lib/submissions/submissionService', () => ({ getMySubmissionByReference: vi.fn() }));
vi.mock('@/lib/flows/flowService', () => ({
  getFlowForm: vi.fn(), latestModuleRevisions: vi.fn(), loadPinnedModules: vi.fn(),
}));
vi.mock('@/lib/flows/flowDrafts', () => ({ getFlowDraft: vi.fn(), replaceFlowDraft: vi.fn() }));
vi.mock('@/lib/flows/duplicate/auditDuplicate', () => ({ auditDuplicate: vi.fn() }));

import { duplicateFlowResponse, DRAFT_EXISTS_MESSAGE } from '@/lib/flows/duplicate/duplicateFlowResponse';
import { companyRefusal } from '@/lib/flows/companyGuard';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft, replaceFlowDraft } from '@/lib/flows/flowDrafts';
import { auditDuplicate } from '@/lib/flows/duplicate/auditDuplicate';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { testModules, answersWith } from '../fixtures';

const user = { id: 'user-1', role: 'client' } as any;
const form = { id: 'flow-1', slug: 'build-sheet', name: 'Build sheet' } as any;
const stored = answersWith({ start: { main: { note: 'hello' } } });
const submission = {
  id: 'sub-1', user_id: 'user-1', reference: 'BS-ABC12345', status: 'approved', version: 4,
  form_id: null, form_schema_id: 'flow-1', form_data: stored, flow_version: BUILD_SHEET_FLOW.version,
  module_revisions: { 'die-info': 1 }, document_number: 'QP-F-1',
} as any;
const pins = { 'die-info': 7 };
const request = { reference: 'BS-ABC12345', replaceDraft: false };

describe('duplicateFlowResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(companyRefusal).mockResolvedValue(null);
    vi.mocked(getMySubmissionByReference).mockResolvedValue(submission);
    vi.mocked(getFlowForm).mockResolvedValue(form);
    vi.mocked(getFlowDraft).mockResolvedValue(null);
    vi.mocked(latestModuleRevisions).mockResolvedValue(pins);
    vi.mocked(loadPinnedModules).mockResolvedValue(testModules());
    vi.mocked(replaceFlowDraft).mockResolvedValue({} as any);
  });

  it('writes a new draft with the answers only, the latest pins and the start position', async () => {
    const response = await duplicateFlowResponse(user, request);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ formSlug: 'build-sheet' });
    expect(getMySubmissionByReference).toHaveBeenCalledWith('BS-ABC12345', 'user-1');
    expect(loadPinnedModules).toHaveBeenCalledWith(pins);
    expect(replaceFlowDraft).toHaveBeenCalledWith({
      formId: 'flow-1',
      userId: 'user-1',
      data: stored,
      position: { section: 'start', step: 0 },
      pins,
      flowVersion: BUILD_SHEET_FLOW.version,
    });
    expect(auditDuplicate).toHaveBeenCalledWith({ userId: 'user-1', submissionId: 'sub-1', reference: 'BS-ABC12345' });
  });

  it('refuses a client without a company', async () => {
    const refusal = new Response(null, { status: 403 });
    vi.mocked(companyRefusal).mockResolvedValue(refusal);

    expect(await duplicateFlowResponse(user, request)).toBe(refusal);
    expect(getMySubmissionByReference).not.toHaveBeenCalled();
  });

  it('returns 404 for a reference that is not the user\'s own', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    expect((await duplicateFlowResponse(user, request)).status).toBe(404);
  });

  it('returns 422 when the submission is not a build sheet', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ ...submission, form_schema_id: null, form_id: 'other' });
    expect((await duplicateFlowResponse(user, request)).status).toBe(422);
  });

  it('returns 422 when there is no build sheet form', async () => {
    vi.mocked(getFlowForm).mockResolvedValue(null);
    expect((await duplicateFlowResponse(user, request)).status).toBe(422);
  });

  it('returns 422 when the stored answers are not an order', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ ...submission, form_data: { step1: {} }, flow_version: undefined });
    expect((await duplicateFlowResponse(user, request)).status).toBe(422);
    expect(replaceFlowDraft).not.toHaveBeenCalled();
  });

  it('returns 409 draft_exists without writing when a draft is in progress', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ form_id: 'flow-1' } as any);

    const response = await duplicateFlowResponse(user, request);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: DRAFT_EXISTS_MESSAGE, code: 'draft_exists' });
    expect(replaceFlowDraft).not.toHaveBeenCalled();
  });

  it('replaces a draft in progress once the client confirmed', async () => {
    const response = await duplicateFlowResponse(user, { ...request, replaceDraft: true });

    expect(response.status).toBe(201);
    expect(getFlowDraft).not.toHaveBeenCalled();
    expect(replaceFlowDraft).toHaveBeenCalled();
  });

  it('returns 409 when a latest module revision is missing', async () => {
    vi.mocked(latestModuleRevisions).mockRejectedValue(new MissingRevisionError('die-info', 0));
    expect((await duplicateFlowResponse(user, request)).status).toBe(409);
  });
});
