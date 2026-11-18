// The filled orders the QP sheet tests start from must pass on their own, so
// each sheet test fails only on what it changes.
import { describe, it, expect } from 'vitest';
import { filledBuild, filledOrder, submit } from './sheetFixtures';

describe('QP sheet baseline orders', () => {
  it.each([
    ['standard', 'waffle_pack', false],
    ['overmold', 'waffle_pack', false],
    ['bgaFcCob', 'waffle_pack', false],
    ['standard', 'wafer_prep', true],
  ] as const)('a filled %s build with %s die is valid', (type, arrival, waferPrep) => {
    const result = submit(filledOrder(filledBuild(type, arrival), waferPrep));
    expect(result.errors).toEqual({});
    expect(result.valid).toBe(true);
  });
});
