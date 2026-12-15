import { describe, it, expect } from 'vitest';
import { staffEditModules, validateStaffFlowEdit } from '@/lib/submissions/staffFlowEdit';
import { answersWith, testModules } from '../flows/fixtures';

function modulesWithHiddenParts() {
  const modules = testModules();
  modules['shared-start'].steps[0].fields.push(
    { id: 'qp_processing', type: 'text', label: 'QP processing', internal: true },
    { id: 'retired', type: 'text', label: 'Retired', disabled: true, validation: { required: true } },
  );
  return modules;
}

describe('staff edits of a build sheet', () => {
  it('offers only what the client was asked', () => {
    const fields = staffEditModules(modulesWithHiddenParts())['shared-start'].steps[0].fields;
    expect(fields.map((field) => field.id)).toEqual(['note']);
  });

  it('refuses a QP-only value and is not held up by a switched-off question', () => {
    const answers = answersWith({ services: { waferPrep: true }, start: { main: { note: 'hi' } } });
    expect(validateStaffFlowEdit(modulesWithHiddenParts(), answers).errors.start).toBeUndefined();

    const withInternal = { ...answers, start: { main: { note: 'hi', qp_processing: 'x' } } };
    expect(validateStaffFlowEdit(modulesWithHiddenParts(), withInternal).valid).toBe(false);
  });
});
