import { describe, expect, it } from 'vitest';
import { groupEntryErrors } from '@/lib/forms/groupValidation';
import type { FormField } from '@/lib/forms/types';

const lots: FormField = {
  id: 'lots', type: 'group', label: 'Lots',
  children: [
    { id: 'kind', type: 'text', label: 'Kind', validation: { required: true } },
    { id: 'n', type: 'number', label: 'Quantity', validation: { required: true, min: 1, integer: true } },
    { id: 'spare', type: 'number', label: 'Spare', validation: { integer: true }, showIf: [{ field: 'row.kind', operator: 'eq', value: 'a' }] },
  ],
  rowToggles: [
    { id: 'same', label: 'Same quantity', childId: 'n', mode: 'shared' },
    { id: 'skip', label: 'No quantity', childId: 'n', mode: 'waive' },
  ],
};
const whole = 'Quantity must be a whole number';

describe('groupEntryErrors', () => {
  it('keys a value error by the row on screen and leaves blanks alone', () => {
    expect(groupEntryErrors(lots, [{}, { n: 1.5 }], 'lots')).toEqual({ 'lots[1].n': whole });
  });

  it('checks a conditional child only while its row shows it', () => {
    const rows = [{ kind: 'a', spare: 0.5 }, { kind: 'b', spare: 0.5 }];
    expect(groupEntryErrors(lots, rows, 'lots')).toEqual({ 'lots[0].spare': 'Spare must be a whole number' });
  });

  it('checks a shared child once and a waived child never', () => {
    const rows = [{ n: 1.5 }, { n: 1.5 }];
    expect(groupEntryErrors(lots, rows, 'lots', { same: true })).toEqual({ 'lots[shared].n': whole });
    expect(groupEntryErrors(lots, rows, 'lots', { skip: true })).toEqual({});
  });

  it.each([undefined, 'text', [null]])('has nothing to say about %o', (value) => {
    expect(groupEntryErrors(lots, value, 'lots')).toEqual({});
  });

  it('has nothing to check in a group with no children', () => {
    expect(groupEntryErrors({ id: 'lots', type: 'group', label: 'Lots' }, [{ n: 1.5 }], 'lots')).toEqual({});
  });
});
