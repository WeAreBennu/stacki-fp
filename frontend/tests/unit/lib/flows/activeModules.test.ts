// #123: switched-off steps and fields are left out of new drafts; a module
// with every step switched off drops out of the builds that use it.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { activeSteps } from '@/lib/forms/activeSchema';
import { activeModules } from '@/lib/flows/activeModules';
import { flowUsagesOf } from '@/lib/flows/flowUsages';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { previewModules } from '@/components/flows/localFlowBackend';
import { loadFlowResponse } from '@/lib/flows/flowResponses';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { emptyAnswers } from '@/lib/flows/answers';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import { submitForm } from '@/lib/forms/formService';
import type { FormStep } from '@/lib/forms/types';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';
import { testModules } from './fixtures';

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

const steps: FormStep[] = [
  { id: 'a', title: 'A', fields: [{ id: 'x', type: 'text', label: 'X' }, { id: 'marking', type: 'text', label: 'Backside marking', disabled: true }] },
  { id: 'b', title: 'B', disabled: true, fields: [{ id: 'y', type: 'text', label: 'Y' }] },
  { id: 'c', title: 'C', fields: [{ id: 'z', type: 'text', label: 'Z' }] },
];

describe('activeSteps', () => {
  it('leaves out switched-off steps and fields and keeps untouched steps as they are', () => {
    const out = activeSteps(steps);
    expect(out.map((s) => s.id)).toEqual(['a', 'c']);
    expect(out[0].fields.map((f) => f.id)).toEqual(['x']);
    expect(out[1]).toBe(steps[2]);
  });
});

describe('a switched-off service', () => {
  it('drops a build module whose steps are all switched off', () => {
    const modules: ModuleSchemas = testModules();
    const answers: FlowAnswers = {
      ...emptyAnswers(),
      builds: [{ id: 'b1', type: 'standard', name: 'Build', dieArrival: 'waffle_pack', modules: {} }],
    };
    const before = resolveFlow(BUILD_SHEET_FLOW, modules, answers).map((s) => s.path);
    const marking = BUILD_SHEET_FLOW.layouts.standard.find((e) => e.module === 'marking')!;
    const off = { ...modules, marking: { ...modules.marking, steps: modules.marking.steps.map((s) => ({ ...s, disabled: true })) } };
    const after = resolveFlow(BUILD_SHEET_FLOW, activeModules(off), answers).map((s) => s.path);
    expect(before).toContain(`build:b1:${marking.key}`);
    expect(after).not.toContain(`build:b1:${marking.key}`);
  });
});

describe('flowUsagesOf', () => {
  it('names the flow for a guarded field only', () => {
    expect(flowUsagesOf(BUILD_SHEET_FLOW, 'bga-assembly-type', 'assembly', 'assembly_type')).toEqual([
      { kind: 'flow', by: 'The build sheet flow (other sections read it)', stepId: 'assembly', fieldId: 'assembly_type', ref: 'assembly.assembly_type' },
    ]);
    expect(flowUsagesOf(BUILD_SHEET_FLOW, 'bga-assembly-type', 'assembly', 'other')).toEqual([]);
  });
});

describe('new drafts leave switched-off parts out', () => {
  const modules = { m: { slug: 'm', name: 'M', revision: 1, steps } } as any;
  const expected = { m: { slug: 'm', name: 'M', revision: 1, steps: activeSteps(steps) } };
  const user = { id: 'u', role: 'client' } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(loadPinnedModules).mockResolvedValue(modules);
    vi.mocked(getFlowDraft).mockResolvedValue(null);
  });

  it('on load and on submit', async () => {
    vi.mocked(getFlowForm).mockResolvedValue({ id: 'f', name: 'Build sheet' } as any);
    vi.mocked(latestModuleRevisions).mockResolvedValue({ m: 1 });
    expect((await (await loadFlowResponse(user)).json()).modules).toEqual(expected);

    vi.mocked(validateFlowSubmission).mockReturnValue({ valid: true, errors: {}, blockingErrors: {}, data: emptyAnswers(), warnings: [] });
    vi.mocked(submitForm).mockResolvedValue('s');
    await submitFlowResponse({ id: 'f' } as any, user, { data: emptyAnswers(), pins: { m: 1 } }, async () => undefined);
    expect(vi.mocked(validateFlowSubmission).mock.calls[0][1]).toEqual(expected);
  });

  it('in the QA preview', () => {
    const { modules: preview } = previewModules([{ slug: 'm', name: 'M', description: '', steps }]);
    expect(preview.m.steps).toEqual(activeSteps(steps));
  });
});
