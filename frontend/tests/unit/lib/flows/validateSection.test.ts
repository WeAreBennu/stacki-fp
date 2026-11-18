// Tests for servicesErrors, validateSection and pruneHidden.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { servicesErrors, validateSection } from '@/lib/flows/validateSection';
import { pruneHidden } from '@/lib/flows/pruneHidden';
import type { Build, FlowAnswers, Section } from '@/lib/flows/types';
import type { FormSchema, FormStep } from '@/lib/forms/types';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { answersWith, testModules } from './fixtures';

const modules = testModules();
const scope = { start: {}, furnished: {}, waferPrep: null };

const build = (id: string, name: string, extra: Partial<Build> = {}): Build => ({
  id,
  type: 'standard',
  name,
  dieArrival: 'tape',
  modules: {},
  ...extra,
});

const sectionAt = (answers: FlowAnswers, path: string): Section => {
  const found = resolveFlow(BUILD_SHEET_FLOW, modules, answers).find((s) => s.path === path);
  if (!found) throw new Error(`no section ${path}`);
  return found;
};

describe('servicesErrors', () => {
  it('reports an empty order', () => {
    expect(servicesErrors(emptyAnswers())).toEqual({
      'services.order': 'Choose wafer prep or at least one assembly build',
    });
  });

  it('reports nothing when wafer prep is on with no builds', () => {
    expect(servicesErrors(answersWith({ services: { waferPrep: true } }))).toEqual({});
  });

  it('reports a missing die arrival and a wafer prep arrival while wafer prep is off', () => {
    const answers = answersWith({
      builds: [
        build('b_aaaaaaaaaa', 'One', { dieArrival: null }),
        build('b_bbbbbbbbbb', 'Two', { dieArrival: 'wafer_prep' }),
      ],
    });
    expect(servicesErrors(answers)).toEqual({
      'builds.b_aaaaaaaaaa.dieArrival': 'Choose how the die arrive',
      'builds.b_bbbbbbbbbb.dieArrival': 'Wafer prep is not selected',
    });
  });

  it('accepts wafer_prep arrival while wafer prep is on', () => {
    const answers = answersWith({
      services: { waferPrep: true },
      builds: [build('b_aaaaaaaaaa', 'One', { dieArrival: 'wafer_prep' })],
    });
    expect(servicesErrors(answers)).toEqual({});
  });

  it('reports a blank build name', () => {
    const answers = answersWith({
      builds: [build('b_aaaaaaaaaa', '  ')],
    });
    expect(servicesErrors(answers)).toEqual({
      'builds.b_aaaaaaaaaa.name': 'Enter a build name',
    });
  });
});

describe('validateSection', () => {
  it('uses servicesErrors and returns empty data for the services section', () => {
    const answers = emptyAnswers();
    const result = validateSection(sectionAt(answers, 'services'), answers);
    expect(result).toEqual({
      errors: { 'services.order': 'Choose wafer prep or at least one assembly build' },
      data: {},
      warnings: [],
    });
  });

  it('reports a required field left empty in a fixed section', () => {
    const answers = emptyAnswers();
    const result = validateSection(sectionAt(answers, 'start'), answers);
    expect(result.errors).toEqual({ 'main.note': expect.any(String) });
  });

  it('returns the validated data for a valid section', () => {
    const answers = answersWith({ start: { main: { note: 'hi' } } });
    const result = validateSection(sectionAt(answers, 'start'), answers);
    expect(result.errors).toEqual({});
    expect(result.data.main).toEqual({ note: 'hi' });
  });
});

describe('validateSubmission with scope', () => {
  const schema = {
    steps: [
      {
        id: 'main',
        title: 'Main',
        fields: [{ id: 'note', type: 'text', label: 'Note' }],
      },
      {
        id: 'gated',
        title: 'Gated',
        showIf: [{ field: 'start.main.note', operator: 'eq', value: 'yes' }],
        fields: [{ id: 'required', type: 'text', label: 'Required', validation: { required: true } }],
      },
    ],
  } as unknown as FormSchema;

  it('validates a gated step only when the scope says so', () => {
    const data = { main: {}, gated: {} };
    expect(validateSubmission(schema, data, scope).errors).toEqual({});
    const withScope = { start: { main: { note: 'yes' } }, furnished: {}, waferPrep: null };
    expect(validateSubmission(schema, data, withScope).errors).toEqual({
      'gated.required': expect.any(String),
    });
  });
});

describe('pruneHidden', () => {
  const steps: FormStep[] = [
    {
      id: 'main',
      title: 'Main',
      fields: [
        { id: 'note', type: 'text', label: 'Note' },
        {
          id: 'detail',
          type: 'text',
          label: 'Detail',
          showIf: [{ field: 'main.note', operator: 'eq', value: 'yes' }],
        },
        {
          id: 'total',
          type: 'number',
          label: 'Total',
          calculate: { formula: 'main.note', dependencies: ['main.note'] },
          showIf: [{ field: 'main.note', operator: 'eq', value: 'never' }],
        },
      ],
    },
    {
      id: 'extra',
      title: 'Extra',
      showIf: [{ field: 'main.note', operator: 'eq', value: 'yes' }],
      fields: [{ id: 'x', type: 'text', label: 'X' }],
    },
  ];

  it('drops hidden steps and hidden fields, keeps the first step and unknown steps', () => {
    const data = {
      main: { note: 'no', detail: 'd', total: 3 },
      extra: { x: '1' },
      ghost: { a: 1 },
    };
    const pruned = pruneHidden(steps, data, { formData: data, currentStep: 0, scope });
    expect(pruned).toEqual({ main: { note: 'no', total: 3 }, ghost: { a: 1 } });
  });

  it('keeps a hidden step only when its condition holds', () => {
    const data = { main: { note: 'yes', detail: 'd' }, extra: { x: '1' } };
    const pruned = pruneHidden(steps, data, { formData: data, currentStep: 0, scope });
    expect(pruned).toEqual({ main: { note: 'yes', detail: 'd' }, extra: { x: '1' } });
  });
});
