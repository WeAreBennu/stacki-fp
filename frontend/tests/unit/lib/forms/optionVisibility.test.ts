import { describe, it, expect } from 'vitest';
import {
  availableOptions,
  checkUnavailableOptions,
  clearUnavailableOptions,
  clearedOptionsMessage,
  shownOptions,
  unavailableReason,
} from '@/lib/forms/optionVisibility';
import type { EvaluationContext, FormField } from '@/lib/forms/types';

// QP's paper wire list: 0.8 mil needs a pad opening over 45 um, 1.0 mil over 50 um.
const wire = {
  id: 'wire',
  type: 'select',
  label: 'Wire size',
  options: [
    { label: '0.7 mil', value: '0_7' },
    {
      label: '0.8 mil', value: '0_8',
      showIf: [{ field: 'die.pad', operator: 'gt', value: 45 }],
      whenUnavailable: 'disable',
      unavailableMessage: '0.8 mil wire needs a pad opening over 45 um.',
    },
    { label: '1.0 mil', value: '1_0', showIf: [{ field: 'die.pad', operator: 'gt', value: 50 }] },
  ],
} as unknown as FormField;
const [o07, o08, o10] = wire.options!;

const padOf = (pad: number): EvaluationContext => ({ formData: { die: { pad } }, currentStep: 0 });

describe('availableOptions', () => {
  it('keeps options without a condition and those whose condition holds', () => {
    expect(availableOptions(wire, padOf(48)).map((o) => o.value)).toEqual(['0_7', '0_8']);
    expect(availableOptions(wire, padOf(60)).map((o) => o.value)).toEqual(['0_7', '0_8', '1_0']);
    expect(availableOptions(wire, padOf(40)).map((o) => o.value)).toEqual(['0_7']);
  });

  it('returns no options for a field without any', () => {
    expect(availableOptions({ id: 'x', type: 'text', label: 'X' } as FormField, padOf(1))).toEqual([]);
  });
});

describe('shownOptions', () => {
  it('lists a disabled option greyed out and leaves a hidden one out', () => {
    expect(shownOptions(wire, padOf(40))).toEqual([
      { option: o07, available: true },
      { option: o08, available: false },
    ]);
  });

  it('lists every option as available once the conditions hold', () => {
    expect(shownOptions(wire, padOf(60)).every((shown) => shown.available)).toBe(true);
  });

  it('returns nothing for a field without options', () => {
    expect(shownOptions({}, padOf(1))).toEqual([]);
  });
});

describe('clearUnavailableOptions', () => {
  const available = availableOptions(wire, padOf(48));

  it('clears a single value that is no longer offered', () => {
    expect(clearUnavailableOptions(wire, '1_0', available)).toEqual({ value: null, removed: [o10] });
  });

  it('drops unavailable values from a list and keeps the rest', () => {
    expect(clearUnavailableOptions(wire, ['0_7', '1_0'], available)).toEqual({ value: ['0_7'], removed: [o10] });
  });

  it('leaves offered, empty and unknown values alone', () => {
    expect(clearUnavailableOptions(wire, '0_8', available).removed).toEqual([]);
    expect(clearUnavailableOptions(wire, ['0_7'], available).removed).toEqual([]);
    expect(clearUnavailableOptions(wire, null, available)).toEqual({ value: null, removed: [] });
    expect(clearUnavailableOptions(wire, 'gone', available)).toEqual({ value: 'gone', removed: [] });
  });
});

describe('messages', () => {
  it('names each cleared choice and why it went', () => {
    expect(clearedOptionsMessage(wire, [o08, o10])).toBe(
      'Wire size: "0.8 mil" was cleared. 0.8 mil wire needs a pad opening over 45 um. ' +
        '"1.0 mil" was cleared. It is not available with your other answers.',
    );
  });

  it('gives the option reason, or a default one', () => {
    expect(unavailableReason(o08)).toBe('0.8 mil wire needs a pad opening over 45 um.');
    expect(unavailableReason(o10)).toBe('It is not available with your other answers.');
  });
});

describe('checkUnavailableOptions', () => {
  it('rejects a value whose option is unavailable, with the reason', () => {
    const errors: Record<string, string> = {};
    checkUnavailableOptions(wire, '0_8', padOf(40), errors, 'bonding.wire');
    expect(errors).toEqual({ 'bonding.wire': 'Wire size: 0.8 mil wire needs a pad opening over 45 um.' });
  });

  it('rejects an unavailable value inside a list', () => {
    const errors: Record<string, string> = {};
    checkUnavailableOptions(wire, ['0_7', '1_0'], padOf(48), errors, 'k');
    expect(errors.k).toBe('Wire size: "1.0 mil" is not available with your other answers.');
  });

  it('accepts offered and empty values', () => {
    const errors: Record<string, string> = {};
    checkUnavailableOptions(wire, '0_8', padOf(48), errors, 'k');
    checkUnavailableOptions(wire, undefined, padOf(48), errors, 'k');
    expect(errors).toEqual({});
  });
});
