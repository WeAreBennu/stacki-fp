// Unit tests for submitFlowResponse: the build sheet submit endpoint's response.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import { submitForm } from '@/lib/forms/formService';
import * as Sentry from '@sentry/astro';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ service: true })) }));
const { companyRefusal } = vi.hoisted(() => ({ companyRefusal: vi.fn() }));
vi.mock('@/lib/flows/companyGuard', () => ({ companyRefusal }));


vi.mock('@/lib/flows/flowService', () => ({
  loadPinnedModules: vi.fn(),
}));

vi.mock('@/lib/flows/flowDrafts', () => ({
  getFlowDraft: vi.fn(),
}));

vi.mock('@/lib/flows/migrateFlowAnswers', () => ({
  migrateFlowAnswers: vi.fn((answers: unknown) => answers),
}));

vi.mock('@/lib/flows/validateFlowSubmission', () => ({
  validateFlowSubmission: vi.fn(),
}));

vi.mock('@/lib/forms/formService', () => ({
  submitForm: vi.fn(),
}));

const user = { id: 'user-1', role: 'client' } as any;
const schema = { id: 'flow-1', name: 'Build sheet', kind: 'flow', steps: [] } as any;
const modules = { 'die-info': { slug: 'die-info', name: 'Die info', revision: 2, steps: [] } };
const answers = emptyAnswers();
const afterSubmit = vi.fn(async (_id: string) => undefined);
const draft = { module_revisions: { 'die-info': 1 }, flow_version: BUILD_SHEET_FLOW.version };

describe('submitFlowResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    companyRefusal.mockResolvedValue(null);
    vi.mocked(getFlowDraft).mockResolvedValue(null);
    vi.mocked(loadPinnedModules).mockResolvedValue(modules as any);
    vi.mocked(migrateFlowAnswers).mockImplementation((value: unknown) => value);
    vi.mocked(validateFlowSubmission).mockReturnValue({ valid: true, errors: {}, blockingErrors: {}, data: answers, warnings: [] });
    vi.mocked(submitForm).mockResolvedValue('submission-1');
  });

  it('runs the after-submit step (PDF-on-submit) with the new id', async () => {
    const response = await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 2 } }, afterSubmit);
    expect(response.status).toBe(200);
    expect(afterSubmit).toHaveBeenCalledWith('submission-1');
  });

  it('uses the draft pins over the body pins', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);

    await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 2 } }, afterSubmit);

    expect(getFlowDraft).toHaveBeenCalledWith('flow-1', 'user-1');
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 1 });
  });

  it('uses the body pins when there is no draft', async () => {
    await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 2 } }, afterSubmit);

    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 2 });
  });

  it('returns 400 Pins required when there is no draft and no body pins', async () => {
    const response = await submitFlowResponse(schema, user, { data: answers }, afterSubmit);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Pins required' });
    expect(submitForm).not.toHaveBeenCalled();
  });

  it.each([['text'], [null]])(
    'treats a non-object body (%s) as an empty envelope with no pins',
    async (body) => {
      const response = await submitFlowResponse(schema, user, body, afterSubmit);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'Pins required' });
    },
  );

  it('migrates the answers from the draft flow version', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ ...draft, flow_version: 1 } as any);

    await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 2 } }, afterSubmit);

    expect(migrateFlowAnswers).toHaveBeenCalledWith(answers, 1);
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 2 });
  });

  it('migrates from the current flow version when the draft has none', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ ...draft, flow_version: null } as any);

    await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 2 } }, afterSubmit);

    expect(migrateFlowAnswers).toHaveBeenCalledWith(answers, BUILD_SHEET_FLOW.version);
  });

  it('passes a missing data envelope to validation and returns its 400', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);
    const envelopeErrors = { envelope: { '': 'Required' } };
    vi.mocked(validateFlowSubmission).mockReturnValue({
      valid: false,
      errors: envelopeErrors,
      blockingErrors: envelopeErrors,
      data: null,
      warnings: [],
    });

    const response = await submitFlowResponse(schema, user, {}, afterSubmit);

    expect(validateFlowSubmission).toHaveBeenCalledWith(BUILD_SHEET_FLOW, modules, undefined);
    expect(response.status).toBe(400);
  });

  it('returns 400 with the blocking validation details for an invalid order', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);
    const errors = { services: { 'services.order': 'Choose an order' } };
    vi.mocked(validateFlowSubmission).mockReturnValue({ valid: false, errors, blockingErrors: errors, data: null, warnings: [] });

    const response = await submitFlowResponse(schema, user, { data: answers }, afterSubmit);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Validation failed', details: errors });
    expect(submitForm).not.toHaveBeenCalled();
  });

  it('accepts an order with non-branching entry errors when blockingErrors is empty', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);
    vi.mocked(validateFlowSubmission).mockReturnValue({
      valid: true,
      errors: { start: { 'main.note': 'Note is required' } },
      blockingErrors: {},
      data: answers,
      warnings: [],
    });

    const response = await submitFlowResponse(schema, user, { data: answers }, afterSubmit);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 'submission-1' });
    expect(submitForm).toHaveBeenCalled();
  });

  it('submits a valid order with its module revisions and flow version', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);

    const response = await submitFlowResponse(schema, user, { data: answers }, afterSubmit);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 'submission-1' });
    expect(submitForm).toHaveBeenCalledWith({
      form_id: 'flow-1',
      user_id: 'user-1',
      data: answers,
      module_revisions: { 'die-info': 1 },
      flow_version: BUILD_SHEET_FLOW.version,
      rule_warnings: [],
    });
  });

  it('returns 409 with the exact message and reports a missing revision', async () => {
    const error = new MissingRevisionError('die-info', 1);
    vi.mocked(loadPinnedModules).mockRejectedValue(error);

    const response = await submitFlowResponse(schema, user, { data: answers, pins: { 'die-info': 1 } }, afterSubmit);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: 'This build sheet version is no longer available. Contact QP.',
    });
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });

  it('returns a safe 500 for other errors', async () => {
    vi.mocked(submitForm).mockRejectedValue(new Error('db down'));
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);

    const response = await submitFlowResponse(schema, user, { data: answers }, afterSubmit);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'An unexpected error occurred. Please try again.',
    });
  });

  it('refuses a client without a company before anything else (#199)', async () => {
    const refused = new Response('{}', { status: 403 });
    companyRefusal.mockResolvedValueOnce(refused);
    expect(await submitFlowResponse(schema, user, { data: answers }, afterSubmit)).toBe(refused);
    expect(companyRefusal).toHaveBeenCalledWith({ service: true }, user);
    expect(getFlowDraft).not.toHaveBeenCalled();
  });
});
