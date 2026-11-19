import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const build = (field: Record<string, unknown>) =>
  createFormSchemaInput.safeParse({ name: 'Form', steps: [{ id: 's1', title: 'Step', fields: [field] }] });

const conditional = {
  label: '1.0 mil', value: '1_0',
  showIf: [{ field: 'start.die.pad', operator: 'gt', value: 50 }],
  whenUnavailable: 'disable',
  unavailableMessage: 'Needs a pad opening over 50 um.',
};

describe('createFormSchemaInput option conditions', () => {
  it('accepts an option with a condition and a reason', () => {
    const result = build({ id: 'wire', type: 'select', label: 'Wire', options: [conditional] });
    expect(result.success).toBe(true);
    expect(result.data?.steps[0].fields[0].options?.[0]).toEqual(conditional);
  });

  it('refuses an empty reason', () => {
    const option = { ...conditional, unavailableMessage: '' };
    expect(build({ id: 'wire', type: 'select', label: 'Wire', options: [option] }).success).toBe(false);
  });

  it('refuses a condition on an option of a group child', () => {
    const group = {
      id: 'rows', type: 'group', label: 'Rows',
      children: [{ id: 'wire', type: 'select', label: 'Wire', options: [conditional] }],
    };
    expect(build(group).success).toBe(false);
    const plain = { ...group, children: [{ id: 'wire', type: 'select', label: 'Wire', options: [{ label: 'A', value: 'a' }] }] };
    expect(build(plain).success).toBe(true);
  });
});
