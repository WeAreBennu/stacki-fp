// Tests for the visible steps of a runner page and validating them together.
import { describe, it, expect } from 'vitest';
import { pageSteps, validatePageSteps } from '@/lib/flows/pageSteps';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers, Section } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';
import { answersWith } from './fixtures';

const noteStep = (id: string, extra: Partial<FormStep> = {}): FormStep => ({
  id,
  title: `Step ${id}`,
  fields: [{ id: 'note', type: 'text', label: 'Note', validation: { required: true } }],
  ...extra,
});

const section = (path: Section['path'], steps: FormStep[]): Section => ({
  path, title: path, module: 'm', steps, scope: { start: {}, furnished: {}, waferPrep: null },
});

const page = (sections: Section[]): FlowPage => ({
  key: sections[0].path, title: 'Page', group: 'start', sections,
});

describe('pageSteps', () => {
  it('lists every visible step of every section, keyed by section and step', () => {
    const steps = pageSteps(
      page([section('start', [noteStep('a'), noteStep('b')]), section('furnished', [noteStep('c')])]),
      answersWith({}),
      'form-1',
    );
    expect(steps.map((s) => s.key)).toEqual(['start/a', 'start/b', 'furnished/c']);
  });

  it('gives each step its section data and a context for its index', () => {
    const answers: FlowAnswers = answersWith({ start: { b: { note: 'x' } } });
    const [, second] = pageSteps(page([section('start', [noteStep('a'), noteStep('b')])]), answers, 'form-1');
    expect(second.data).toEqual({ b: { note: 'x' } });
    expect(second.context).toMatchObject({ formData: { b: { note: 'x' } }, currentStep: 1, formId: 'form-1' });
  });

  it('drops a later step hidden by its condition but always keeps the first', () => {
    const hiddenIf = { showIf: [{ field: 'start.a.note', operator: 'eq' as const, value: 'show' }] };
    const steps = pageSteps(
      page([section('start', [noteStep('a', hiddenIf), noteStep('b', hiddenIf)])]),
      answersWith({}),
      'form-1',
    );
    expect(steps.map((s) => s.key)).toEqual(['start/a']);
  });
});

describe('validatePageSteps', () => {
  const twoSections = page([section('start', [noteStep('a')]), section('furnished', [noteStep('c')])]);

  it('returns the errors of each failing step under its key', () => {
    const answers = answersWith({ start: { a: { note: 'filled' } } });
    expect(validatePageSteps(pageSteps(twoSections, answers, 'f'))).toEqual({
      'furnished/c': { note: 'Note is required' },
    });
  });

  it('returns no entries when every step is valid', () => {
    const answers = answersWith({ start: { a: { note: 'x' } }, furnished: { c: { note: 'y' } } });
    expect(validatePageSteps(pageSteps(twoSections, answers, 'f'))).toEqual({});
  });

  it('skips fields hidden by their condition', () => {
    const conditional: FormStep = {
      id: 'a',
      title: 'A',
      fields: [{
        id: 'extra', type: 'text', label: 'Extra', validation: { required: true },
        showIf: [{ field: 'start.a.kind', operator: 'eq', value: 'other' }],
      }],
    };
    const steps = pageSteps(page([section('start', [conditional])]), answersWith({}), 'f');
    expect(validatePageSteps(steps)).toEqual({});
  });

  it('includes group row rules', () => {
    const grouped: FormStep = {
      id: 'a',
      title: 'A',
      fields: [{
        id: 'rows', type: 'group', label: 'Rows', minRows: 2,
        children: [{ id: 'name', type: 'text', label: 'Name' }],
      }],
    };
    const answers = answersWith({ start: { a: { rows: [{ name: 'one' }] } } });
    const errors = validatePageSteps(pageSteps(page([section('start', [grouped])]), answers, 'f'));
    expect(Object.keys(errors)).toEqual(['start/a']);
  });
});
