import { describe, it, expect } from 'vitest';
import { internalSectionsOf, validateInternalData, withInternalData } from '@/lib/flows/internalData';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { internalSteps } from '@/lib/forms/internalFields';
import type { FormStep } from '@/lib/forms/types';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';

// The QP review block QP asked for: an internal step on the start section.
const review: FormStep = {
  id: 'qp_review', title: 'QP review', internal: true,
  fields: [
    { id: 'signed_by', type: 'text', label: 'Signed by', validation: { required: true } },
    { id: 'outcome', type: 'radio', label: 'Outcome', options: [{ label: 'OK', value: 'ok' }] },
  ],
};

function modulesWithReview(): ModuleSchemas {
  const modules: ModuleSchemas = {};
  for (const seed of BUILD_SHEET_MODULES) {
    const steps = seed.slug === BUILD_SHEET_FLOW.start ? [...seed.steps, review] : seed.steps;
    modules[seed.slug] = { slug: seed.slug, name: seed.name, revision: 1, steps };
  }
  return modules;
}

const answers: FlowAnswers = { ...emptyAnswers(), start: { contact: { name: 'Ada' } } };

describe('internalSteps', () => {
  it('keeps internal steps whole and only the internal fields of other steps', () => {
    const steps: FormStep[] = [
      review,
      { id: 'die', title: 'Die', fields: [{ id: 'pad', type: 'number', label: 'Pad' }, { id: 'n', type: 'text', label: 'N', internal: true }] },
      { id: 'plain', title: 'Plain', fields: [{ id: 'a', type: 'text', label: 'A' }] },
    ];
    expect(internalSteps(steps)).toEqual([review, { id: 'die', title: 'Die', fields: [steps[1].fields[1]] }]);
  });
});

describe('internalSectionsOf', () => {
  it('lists only the sections with internal parts, carrying only those', () => {
    const sections = internalSectionsOf(BUILD_SHEET_FLOW, modulesWithReview(), answers);
    expect(sections.map((s) => s.path)).toEqual(['start']);
    expect(sections[0].steps).toEqual([review]);
  });
});

describe('validateInternalData', () => {
  const sections = internalSectionsOf(BUILD_SHEET_FLOW, modulesWithReview(), answers);

  it('accepts a partial fill: internal required fields never block', () => {
    expect(validateInternalData(sections, { start: { qp_review: { outcome: 'ok' } } })).toEqual({});
  });

  it('refuses unknown sections, client fields and invalid options', () => {
    const errors = validateInternalData(sections, {
      ending: { x: { y: 1 } },
      start: { contact: { name: 'Eve' }, qp_review: { outcome: 'bad' } },
    });
    expect(errors).toEqual({
      ending: 'Unknown section: ending',
      'start.contact.name': 'Unknown field: contact.name',
      'start.qp_review.outcome': 'Outcome has an invalid value',
    });
  });
});

describe('withInternalData', () => {
  it('puts the internal values into the client answers for staff views', () => {
    const merged = withInternalData(answers, { start: { qp_review: { signed_by: 'QP' }, contact: { note: 'n' } } });
    expect(merged.start).toEqual({ contact: { name: 'Ada', note: 'n' }, qp_review: { signed_by: 'QP' } });
    expect(withInternalData(answers, {})).toBe(answers);
  });
});
