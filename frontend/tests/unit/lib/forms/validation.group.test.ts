import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const build = (field: Record<string, unknown>) =>
  createFormSchemaInput.safeParse({
    name: 'Build sheet',
    steps: [{ id: 's1', title: 'Step', fields: [field] }],
  });

const groupField = (overrides: Record<string, unknown> = {}) => ({
  id: 'rows',
  type: 'group',
  label: 'Wafer rows',
  minRows: 1,
  maxRows: 25,
  children: [{ id: 'lot', type: 'text', label: 'Lot', confidential: true }],
  ...overrides,
});

describe('createFormSchemaInput group fields', () => {
  it('accepts a group with children, minRows and maxRows', () => {
    expect(build(groupField()).success).toBe(true);
  });

  it('accepts a group with a row toggle that collapses a child', () => {
    const result = build(
      groupField({ rowToggles: [{ id: 't1', label: 'Lot number is the same for all wafers', childId: 'lot', mode: 'shared' }] })
    );
    expect(result.success).toBe(true);
  });

  it('accepts a waive toggle and rejects an unknown toggle mode', () => {
    expect(build(groupField({ rowToggles: [{ id: 't', label: 'Waive', childId: 'lot', mode: 'waive' }] })).success).toBe(true);
    expect(build(groupField({ rowToggles: [{ id: 't', label: 'X', childId: 'lot', mode: 'hide' }] })).success).toBe(false);
  });

  it('rejects maxRows above 25', () => {
    expect(build(groupField({ maxRows: 26 })).success).toBe(false);
  });

  it('rejects minRows greater than maxRows', () => {
    expect(build(groupField({ minRows: 5, maxRows: 2 })).success).toBe(false);
  });

  it('rejects negative minRows', () => {
    expect(build(groupField({ minRows: -1 })).success).toBe(false);
  });

  it('rejects a group child that is itself a group', () => {
    const nested = groupField({
      children: [{ id: 'inner', type: 'group', label: 'Inner', children: [] }],
    });
    expect(build(nested).success).toBe(false);
  });

  it('rejects a group with no children', () => {
    expect(build(groupField({ children: [] })).success).toBe(false);
  });
});
