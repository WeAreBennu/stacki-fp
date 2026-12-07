// #121: the build sheet load and submit work from the client's view of the
// modules, so internal (QP only) steps and fields never reach the browser.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { clientModules } from '@/lib/flows/clientModules';
import { loadFlowResponse } from '@/lib/flows/flowResponses';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { emptyAnswers } from '@/lib/flows/answers';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import { submitForm } from '@/lib/forms/formService';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/flows/flowService', () => ({
  getFlowForm: vi.fn(), latestModuleRevisions: vi.fn(), loadPinnedModules: vi.fn(),
}));
vi.mock('@/lib/flows/flowDrafts', () => ({ getFlowDraft: vi.fn() }));
vi.mock('@/lib/companies/companyQueries', () => ({ userCompany: vi.fn(async () => ({ id: 'c1' })), companyMainContact: vi.fn(async () => null) }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ service: true })) }));
vi.mock('@/lib/users/ownContact', () => ({ getOwnContact: vi.fn(async () => null), getOwnIdentity: vi.fn(async () => null) }));
vi.mock('@/lib/flows/validateFlowSubmission', () => ({ validateFlowSubmission: vi.fn() }));
vi.mock('@/lib/forms/formService', () => ({ submitForm: vi.fn() }));

const modules = {
  'die-info': {
    slug: 'die-info', name: 'Die info', revision: 1,
    steps: [
      { id: 'die', title: 'Die', fields: [
        { id: 'pad', type: 'number', label: 'Pad' },
        { id: 'qp_check', type: 'text', label: 'QP check', internal: true, validation: { required: true } },
      ] },
      { id: 'review', title: 'QP review', internal: true, fields: [{ id: 'signed', type: 'text', label: 'Signed' }] },
    ],
  },
} as any;
const expected = {
  'die-info': { ...modules['die-info'], steps: [{ id: 'die', title: 'Die', fields: [{ id: 'pad', type: 'number', label: 'Pad' }] }] },
};
const user = { id: 'user-1', role: 'client' } as any;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadPinnedModules).mockResolvedValue(modules);
  vi.mocked(getFlowDraft).mockResolvedValue(null);
});

describe('clientModules', () => {
  it('leaves out internal steps and fields of every module', () => {
    expect(clientModules(modules)).toEqual(expected);
  });
});

describe('build sheet endpoints', () => {
  it('sends the client view of the modules on load', async () => {
    vi.mocked(getFlowForm).mockResolvedValue({ id: 'flow-1', name: 'Build sheet' } as any);
    vi.mocked(latestModuleRevisions).mockResolvedValue({ 'die-info': 1 });
    const body = await (await loadFlowResponse(user)).json();
    expect(body.modules).toEqual(expected);
  });

  it('validates a submit against the client view of the modules', async () => {
    vi.mocked(validateFlowSubmission).mockReturnValue({ valid: true, errors: {}, blockingErrors: {}, data: emptyAnswers(), warnings: [] });
    vi.mocked(submitForm).mockResolvedValue('s-1');
    await submitFlowResponse({ id: 'flow-1' } as any, user, { data: emptyAnswers(), pins: { 'die-info': 1 } }, async () => undefined);
    expect(vi.mocked(validateFlowSubmission).mock.calls[0][1]).toEqual(expected);
  });
});
