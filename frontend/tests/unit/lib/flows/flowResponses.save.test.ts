// Unit tests for saveFlowDraftResponse: the build sheet draft save endpoint's response.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { saveFlowDraftResponse } from '@/lib/flows/flowWriteResponses';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft, saveFlowDraft } from '@/lib/flows/flowDrafts';
import * as Sentry from '@sentry/astro';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ service: true })) }));
const { companyRefusal } = vi.hoisted(() => ({ companyRefusal: vi.fn() }));
vi.mock('@/lib/flows/companyGuard', () => ({ companyRefusal }));

vi.mock('@/lib/forms/formService', () => ({ submitForm: vi.fn() }));


vi.mock('@/lib/flows/flowService', () => ({
  getFlowForm: vi.fn(),
  latestModuleRevisions: vi.fn(),
  loadPinnedModules: vi.fn(),
}));

vi.mock('@/lib/flows/flowDrafts', () => ({
  getFlowDraft: vi.fn(),
  saveFlowDraft: vi.fn(),
}));

const user = { id: 'user-1', role: 'client' } as any;
const schema = { id: 'flow-1', name: 'Build sheet', kind: 'flow', steps: [] } as any;
const modules = { 'die-info': { slug: 'die-info', name: 'Die info', revision: 2, steps: [] } };
const position = { section: 'start', step: 1 };
const savedDraft = { form_id: 'flow-1', user_id: 'user-1' };

function bodyWith(overrides: Record<string, unknown> = {}) {
  return { data: emptyAnswers(), position, pins: { 'die-info': 2 }, ...overrides };
}

async function bodyOf(response: Response) {
  return response.json();
}

describe('saveFlowDraftResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    companyRefusal.mockResolvedValue(null);
    vi.mocked(getFlowDraft).mockResolvedValue(null);
    vi.mocked(loadPinnedModules).mockResolvedValue(modules as any);
    vi.mocked(saveFlowDraft).mockResolvedValue(savedDraft as any);
  });

  it('saves a new draft with the body pins and the current flow version', async () => {
    const response = await saveFlowDraftResponse(schema, user, bodyWith());

    expect(response.status).toBe(200);
    expect(await bodyOf(response)).toEqual({ draft: savedDraft });
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 2 });
    expect(saveFlowDraft).toHaveBeenCalledWith({
      formId: 'flow-1',
      userId: 'user-1',
      data: emptyAnswers(),
      position,
      pins: { 'die-info': 2 },
      flowVersion: BUILD_SHEET_FLOW.version,
    });
  });

  it('keeps the draft pins when a later save sends different pins', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ module_revisions: { 'die-info': 1 }, flow_version: BUILD_SHEET_FLOW.version } as any);

    const response = await saveFlowDraftResponse(schema, user, bodyWith());

    expect(response.status).toBe(200);
    expect(loadPinnedModules).not.toHaveBeenCalled();
    expect(saveFlowDraft).toHaveBeenCalledWith(
      expect.objectContaining({ pins: { 'die-info': 1 } }),
    );
  });

  it('returns 400 Pins required on a first save without pins', async () => {
    const response = await saveFlowDraftResponse(schema, user, bodyWith({ pins: undefined }));

    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual({ error: 'Pins required' });
    expect(saveFlowDraft).not.toHaveBeenCalled();
  });

  it('returns 400 Pins required when the body pins are not positive integers', async () => {
    const response = await saveFlowDraftResponse(
      schema,
      user,
      bodyWith({ pins: { 'die-info': 0 } }),
    );

    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual({ error: 'Pins required' });
  });

  it('returns 400 Pins required when the body pins are empty', async () => {
    const response = await saveFlowDraftResponse(schema, user, bodyWith({ pins: {} }));

    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual({ error: 'Pins required' });
  });

  it('returns 400 when the answers envelope is invalid', async () => {
    const response = await saveFlowDraftResponse(
      schema,
      user,
      bodyWith({ data: { start: 'nope' } }),
    );

    expect(response.status).toBe(400);
    const body = await bodyOf(response);
    expect(body.error).toBe('Validation failed');
    expect(body.details.envelope).toBeDefined();
    expect(saveFlowDraft).not.toHaveBeenCalled();
  });

  it('returns 400 when the position is malformed', async () => {
    const response = await saveFlowDraftResponse(
      schema,
      user,
      bodyWith({ position: { section: '', step: -1 } }),
    );

    expect(response.status).toBe(400);
    const body = await bodyOf(response);
    expect(body.error).toBe('Validation failed');
    expect(body.details.position).toBeDefined();
  });

  it('returns 400 when the body is not an object', async () => {
    const response = await saveFlowDraftResponse(schema, user, 'text');

    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual(expect.objectContaining({ error: 'Validation failed' }));
  });

  it('returns 409 with the exact message and reports a missing revision', async () => {
    const error = new MissingRevisionError('die-info', 2);
    vi.mocked(loadPinnedModules).mockRejectedValue(error);

    const response = await saveFlowDraftResponse(schema, user, bodyWith());

    expect(response.status).toBe(409);
    expect(await bodyOf(response)).toEqual({
      error: 'This build sheet version is no longer available. Contact QP.',
    });
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });

  it('returns a safe 500 for other errors', async () => {
    vi.mocked(saveFlowDraft).mockRejectedValue(new Error('db down'));

    const response = await saveFlowDraftResponse(schema, user, bodyWith());

    expect(response.status).toBe(500);
    expect(await bodyOf(response)).toEqual({
      error: 'An unexpected error occurred. Please try again.',
    });
  });

  it('refuses a client without a company before anything else (#199)', async () => {
    const refused = new Response('{}', { status: 403 });
    companyRefusal.mockResolvedValueOnce(refused);
    expect(await saveFlowDraftResponse(schema, user, bodyWith())).toBe(refused);
    expect(companyRefusal).toHaveBeenCalledWith({ service: true }, user);
    expect(getFlowDraft).not.toHaveBeenCalled();
  });
});
