import { describe, it, expect } from 'vitest';
import { formDataErrorsOf, sectionErrors, stepErrors, unplacedErrors } from '@/lib/submissions/formDataErrors';

const errors = { start: { 'main.note': 'Required', 'mainframe.x': 'Other' }, services: { 'services.order': 'Choose one' } };

describe('form data errors', () => {
  it('reads an error map and ignores anything else', () => {
    expect(formDataErrorsOf(errors)).toEqual(errors);
    expect(formDataErrorsOf([{ path: ['form_data'] }])).toEqual({});
    expect(formDataErrorsOf(undefined)).toEqual({});
  });

  it('finds the errors of one section and one step', () => {
    expect(stepErrors(sectionErrors(errors, 'start'), 'main')).toEqual({ note: 'Required' });
    expect(sectionErrors(errors, 'ending')).toEqual({});
    expect(stepErrors({ 'main.rows[0].lot': 'Lot is required', 'main.nested': {} }, 'main')).toEqual({ 'rows[0].lot': 'Lot is required' });
  });

  it('lists the messages of sections without inputs', () => {
    expect(unplacedErrors(errors, new Set(['start']))).toEqual(['Choose one']);
  });
});
