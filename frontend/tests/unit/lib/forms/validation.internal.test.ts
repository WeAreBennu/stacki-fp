import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const build = (steps: unknown[]) => createFormSchemaInput.safeParse({ name: 'Form', steps });

describe('createFormSchemaInput internal flag (#121)', () => {
  it('accepts an internal step and an internal field', () => {
    const result = build([
      { id: 's1', title: 'Die', fields: [{ id: 'note', type: 'text', label: 'QP note', internal: true }] },
      { id: 's2', title: 'QP review', internal: true, fields: [{ id: 'signed', type: 'text', label: 'Signed' }] },
    ]);
    expect(result.success).toBe(true);
    expect(result.data?.steps[1].internal).toBe(true);
    expect(result.data?.steps[0].fields[0].internal).toBe(true);
  });

  it('refuses an internal group child', () => {
    const group = { id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'x', type: 'text', label: 'X', internal: true }] };
    expect(build([{ id: 's1', title: 'S', fields: [group] }]).success).toBe(false);
  });
});
