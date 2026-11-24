// Unit tests for loadFlowResponse: the build sheet load endpoint's response.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadFlowResponse } from '@/lib/flows/flowResponses';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import { emptyAnswers } from '@/lib/flows/answers';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import * as Sentry from '@sentry/astro';
import { userCompany } from '@/lib/companies/companyQueries';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));

vi.mock('@/lib/flows/flowService', () => ({
  getFlowForm: vi.fn(),
  latestModuleRevisions: vi.fn(),
  loadPinnedModules: vi.fn(),
}));

vi.mock('@/lib/flows/flowDrafts', () => ({
  getFlowDraft: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ service: true })) }));
vi.mock('@/lib/companies/companyQueries', () => ({ userCompany: vi.fn() }));

vi.mock('@/lib/flows/migrateFlowAnswers', () => ({
  migrateFlowAnswers: vi.fn((answers: unknown) => answers),
}));

const user = { id: 'user-1', role: 'client' } as any;
const flow = { id: 'flow-1', name: 'Build sheet', kind: 'flow', steps: [] } as any;
const modules = { 'die-info': { slug: 'die-info', name: 'Die info', revision: 2, steps: [] } };
const draft = {
  form_id: 'flow-1',
  user_id: 'user-1',
  data: { start: { a: 1 } },
  module_revisions: { 'die-info': 1 },
  flow_version: 1,
  flow_position: { section: 'start', step: 2 },
  last_saved_at: '2026-01-01T00:00:00Z',
};

async function bodyOf(response: Response) {
  return response.json();
}

describe('loadFlowResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFlowDraft).mockResolvedValue(null);
    vi.mocked(latestModuleRevisions).mockResolvedValue({ 'die-info': 2 });
    vi.mocked(loadPinnedModules).mockResolvedValue(modules as any);
    vi.mocked(getFlowForm).mockResolvedValue(flow);
    vi.mocked(userCompany).mockResolvedValue(null);
  });

  it('returns 404 when there is no build sheet flow', async () => {
    vi.mocked(getFlowForm).mockResolvedValue(null);

    const response = await loadFlowResponse(user);

    expect(response.status).toBe(404);
    expect(await bodyOf(response)).toEqual({ error: 'Build sheet not found' });
  });

  it('uses the latest module revisions and empty answers when there is no draft', async () => {
    const response = await loadFlowResponse(user);

    expect(response.status).toBe(200);
    expect(latestModuleRevisions).toHaveBeenCalledWith(expect.arrayContaining(['die-info']));
    expect(await bodyOf(response)).toEqual({
      formId: 'flow-1',
      name: 'Build sheet',
      modules,
      pins: { 'die-info': 2 },
      answers: emptyAnswers(),
      position: null,
    });
  });

  it("prefills a new draft's header from the user's company", async () => {
    const start = {
      slug: 'shared-start', name: 'Start', revision: 2,
      steps: [{ id: 'contacts', title: 'Contacts', fields: [{ id: 'company_name', type: 'text', label: 'Company' }] }],
    };
    vi.mocked(loadPinnedModules).mockResolvedValue({ 'shared-start': start } as any);
    vi.mocked(userCompany).mockResolvedValue({ name: 'Acme Inc' } as any);

    const body = await bodyOf(await loadFlowResponse(user));

    expect(userCompany).toHaveBeenCalledWith({ service: true }, 'user-1');
    expect(body.answers.start).toEqual({ contacts: { company_name: 'Acme Inc' } });
  });

  it('uses the draft pins, migrated answers and saved position when a draft exists', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);
    vi.mocked(migrateFlowAnswers).mockReturnValueOnce({ migrated: true });

    const response = await loadFlowResponse(user);
    const body = await bodyOf(response);

    expect(getFlowDraft).toHaveBeenCalledWith('flow-1', 'user-1');
    expect(latestModuleRevisions).not.toHaveBeenCalled();
    expect(migrateFlowAnswers).toHaveBeenCalledWith(draft.data, 1);
    expect(body).toMatchObject({
      pins: { 'die-info': 1 },
      answers: { migrated: true },
      position: { section: 'start', step: 2 },
    });
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 1 });
    expect(userCompany).not.toHaveBeenCalled();
  });

  it('treats a draft without a flow version as version 1', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ ...draft, flow_version: null } as any);

    await loadFlowResponse(user);

    expect(migrateFlowAnswers).toHaveBeenCalledWith(draft.data, 1);
  });

  it('returns 409 with the exact message and reports a missing revision', async () => {
    const error = new MissingRevisionError('die-info', 1);
    vi.mocked(loadPinnedModules).mockRejectedValue(error);

    const response = await loadFlowResponse(user);

    expect(response.status).toBe(409);
    expect(await bodyOf(response)).toEqual({
      error: 'This build sheet version is no longer available. Contact QP.',
    });
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });

  it('returns a safe 500 for other errors', async () => {
    vi.mocked(latestModuleRevisions).mockRejectedValue(new Error('db down'));

    const response = await loadFlowResponse(user);

    expect(response.status).toBe(500);
    expect(await bodyOf(response)).toEqual({
      error: 'An unexpected error occurred. Please try again.',
    });
  });
});
