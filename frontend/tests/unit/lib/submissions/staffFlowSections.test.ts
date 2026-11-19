import { describe, it, expect } from 'vitest';
import { staffFlowView } from '@/lib/submissions/staffFlowSections';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';

const signed = { id: 'signed_by', type: 'text' as const, label: 'Signed by', internal: true };

function modules(): ModuleSchemas {
  const out: ModuleSchemas = {};
  for (const seed of BUILD_SHEET_MODULES) {
    const steps = seed.slug === 'wire-bond'
      ? seed.steps.map((step) => ({ ...step, fields: [...step.fields, signed] }))
      : seed.steps;
    out[seed.slug] = { slug: seed.slug, name: seed.name, revision: 1, steps };
  }
  return out;
}

const answers: FlowAnswers = {
  ...emptyAnswers(),
  builds: [{ id: 'b1', type: 'standard', name: 'Build A', dieArrival: 'waffle_pack', modules: {} }],
};

describe('staffFlowView', () => {
  it('lists the editable internal sections with their build and shows the internal values', () => {
    const internal = { data: { 'build:b1:wireBond': { bonding: { signed_by: 'QP' } } }, version: 2 };
    const view = staffFlowView(modules(), answers, internal);
    expect(view.internal.version).toBe(2);
    expect(view.internal.sections).toEqual([
      { path: 'build:b1:wireBond', title: expect.any(String), group: 'Build A', steps: [{ id: 'bonding', title: 'Wire bond', fields: [signed] }] },
    ]);
    const wire = view.flow_sections.find((s) => s.path === 'build:b1:wireBond');
    expect(wire?.fields).toContainEqual(expect.objectContaining({ label: 'Signed by', value: 'QP' }));
  });

  it('lists no internal sections for fixed sections without internal parts', () => {
    expect(staffFlowView(modules(), emptyAnswers(), { data: {}, version: 0 }).internal.sections).toEqual([]);
  });

  it('lists a fixed section with internal parts without a build group', () => {
    const withReview = modules();
    const start = withReview['shared-start'];
    withReview['shared-start'] = { ...start, steps: [...start.steps, { id: 'qp', title: 'QP', internal: true, fields: [signed] }] };
    const [section] = staffFlowView(withReview, emptyAnswers(), { data: {}, version: 0 }).internal.sections;
    expect(section).toEqual({ path: 'start', title: expect.any(String), steps: [{ id: 'qp', title: 'QP', internal: true, fields: [signed] }] });
  });
});
