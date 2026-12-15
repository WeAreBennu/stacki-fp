// Unit tests for loadFlowResponse: the build sheet load endpoint's response.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadFlowResponse } from '@/lib/flows/flowResponses';
import { MissingRevisionError } from '@/lib/flows/flowErrors';
import { emptyAnswers } from '@/lib/flows/answers';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import * as Sentry from '@sentry/astro';
import { companyMainContact, userCompany } from '@/lib/companies/companyQueries';
import { NO_COMPANY_MESSAGE } from '@/lib/flows/companyGuard';
import { getOwnContact, getOwnIdentity } from '@/lib/users/ownContact';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';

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
vi.mock('@/lib/companies/companyQueries', () => ({ userCompany: vi.fn(), companyMainContact: vi.fn() }));

vi.mock('@/lib/users/ownContact', () => ({ getOwnContact: vi.fn(), getOwnIdentity: vi.fn() }));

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
  flow_version: BUILD_SHEET_FLOW.version,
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
    vi.mocked(userCompany).mockResolvedValue({ id: 'c1', name: 'Acme Inc', main_contact_id: null } as any);
    vi.mocked(companyMainContact).mockResolvedValue(null);
    vi.mocked(getOwnContact).mockResolvedValue(EMPTY_CONTACT);
    vi.mocked(getOwnIdentity).mockResolvedValue(null);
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
      accountContact: EMPTY_CONTACT,
    });
  });

  it("prefills a new draft's header from the user's company", async () => {
    const start = {
      slug: 'shared-start', name: 'Start', revision: 2,
      steps: [{ id: 'contacts', title: 'Contacts', fields: [{ id: 'company_name', type: 'text', label: 'Company' }] }],
    };
    vi.mocked(loadPinnedModules).mockResolvedValue({ 'shared-start': start } as any);
    const contact = { id: 'u2', email: 'g@acme.example', first_name: 'Grace', last_name: null, is_active: true };
    vi.mocked(companyMainContact).mockResolvedValue(contact);

    const body = await bodyOf(await loadFlowResponse(user));

    expect(userCompany).toHaveBeenCalledWith({ service: true }, 'user-1');
    expect(companyMainContact).toHaveBeenCalledWith({ service: true }, expect.objectContaining({ name: 'Acme Inc' }));
    expect(body.answers.start).toEqual({ contacts: { company_name: 'Acme Inc' } });
  });

  it("prefills the user's own name, email, phone and secondary contact over the main contact (#125, #222)", async () => {
    const fields = ['your_name', 'your_email', 'your_phone', 'add_secondary', 'secondary_contacts'].map((id) => ({ id, type: 'text', label: id }));
    const start = { slug: 'shared-start', name: 'Start', revision: 3, steps: [{ id: 'contacts', title: 'Contacts', fields }] };
    vi.mocked(loadPinnedModules).mockResolvedValue({ 'shared-start': start } as any);
    vi.mocked(companyMainContact).mockResolvedValue({ id: 'u2', email: 'g@acme.example', first_name: 'Grace', last_name: null, is_active: true });
    const own = { phone: '+1 512', secondary_contact_name: 'Alan', secondary_contact_email: 'alan@acme.example', secondary_contact_phone: null };
    vi.mocked(getOwnContact).mockResolvedValue(own);
    vi.mocked(getOwnIdentity).mockResolvedValue({ email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace' });

    const body = await bodyOf(await loadFlowResponse(user));

    expect(getOwnContact).toHaveBeenCalledWith({ service: true }, 'user-1');
    expect(getOwnIdentity).toHaveBeenCalledWith({ service: true }, 'user-1');
    expect(body.accountContact).toEqual(own);
    expect(body.answers.start.contacts).toEqual({
      your_name: 'Ada Lovelace',
      your_email: 'ada@acme.example',
      your_phone: '+1 512',
      add_secondary: 'yes',
      secondary_contacts: [{ contact_name: 'Alan', contact_email: 'alan@acme.example' }],
    });
  });

  it('uses the draft pins, migrated answers and saved position when a draft exists', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);
    vi.mocked(migrateFlowAnswers).mockReturnValueOnce({ migrated: true });

    const response = await loadFlowResponse(user);
    const body = await bodyOf(response);

    expect(getFlowDraft).toHaveBeenCalledWith('flow-1', 'user-1');
    expect(latestModuleRevisions).not.toHaveBeenCalled();
    expect(migrateFlowAnswers).toHaveBeenCalledWith(draft.data, BUILD_SHEET_FLOW.version);
    expect(body).toMatchObject({
      pins: { 'die-info': 1 },
      answers: { migrated: true },
      position: { section: 'start', step: 2 },
      accountContact: EMPTY_CONTACT,
    });
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 1 });
  });

  it('fills header details added to the company after the draft was started, keeping what the client entered', async () => {
    const fields = ['company_name', 'company_address', 'company_phone', 'company_email'].map((id) => ({ id, type: 'text', label: id }));
    const start = { slug: 'shared-start', name: 'Start', revision: 2, steps: [{ id: 'contacts', title: 'Contacts', fields }] };
    vi.mocked(loadPinnedModules).mockResolvedValue({ 'shared-start': start } as any);
    vi.mocked(userCompany).mockResolvedValue({
      id: 'c1', name: 'Acme Inc', main_contact_id: null, billing_city: 'Austin', main_phone: '+1 512', contact_email: 'orders@acme.example',
    } as any);
    const contacts = { company_name: 'Acme West', company_phone: '' };
    vi.mocked(getFlowDraft).mockResolvedValue({ ...draft, data: { ...emptyAnswers(), start: { contacts } } } as any);

    const body = await bodyOf(await loadFlowResponse(user));

    expect(body.answers.start.contacts).toEqual({
      company_name: 'Acme West', company_phone: '', company_address: 'Austin', company_email: 'orders@acme.example',
    });
  });

  it('takes the latest modules for a draft from an older flow version (#250)', async () => {
    vi.mocked(getFlowDraft).mockResolvedValue({ ...draft, flow_version: 1 } as any);
    vi.mocked(latestModuleRevisions).mockResolvedValue({ 'die-info': 2 });

    const body = await bodyOf(await loadFlowResponse(user));

    expect(body.pins).toEqual({ 'die-info': 2 });
    expect(loadPinnedModules).toHaveBeenCalledWith({ 'die-info': 2 });
    expect(migrateFlowAnswers).toHaveBeenCalledWith(draft.data, 1);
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

  it('refuses a client without a company with a message to contact QP (#199)', async () => {
    vi.mocked(userCompany).mockResolvedValue(null);
    vi.mocked(getFlowDraft).mockResolvedValue(draft as any);

    const response = await loadFlowResponse(user);

    expect(response.status).toBe(403);
    expect(await bodyOf(response)).toEqual({ error: NO_COMPANY_MESSAGE, reason: 'no_company' });
    expect(getFlowForm).not.toHaveBeenCalled();
  });

  it('lets staff without a company open the build sheet', async () => {
    vi.mocked(userCompany).mockResolvedValue(null);

    expect((await loadFlowResponse({ id: 'admin-1', role: 'admin' } as any)).status).toBe(200);
  });
});
