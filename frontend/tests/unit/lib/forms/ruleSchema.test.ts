import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const fields = [
  { id: 'street', type: 'unit', label: 'Street', units: [{ label: 'um', value: 'um' }] },
  { id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'lid', type: 'text', label: 'Lid' }] },
];
const rule = (extra: Record<string, unknown> = {}) => ({
  id: 'r1', field: 'street', operator: 'gte', right: { value: 45, unit: 'um' }, severity: 'error', message: 'Too narrow', ...extra,
});
const parse = (rules: unknown[]) =>
  createFormSchemaInput.safeParse({ name: 'F', steps: [{ id: 's', title: 'S', fields, rules }] });
const messages = (rules: unknown[]) => {
  const result = parse(rules);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe('step rules schema', () => {
  it('accepts rules with refs, aggregates, when and actions, and keeps them', () => {
    const rules = [
      rule({ left: { ref: 's.street' } }),
      rule({
        id: 'r2', field: 'rows.lid', severity: 'warning', right: { ref: 's.rows', aggregate: 'sum', child: 'lid' },
        when: [{ field: 'row.lid', operator: 'eq', value: 'x' }],
        action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
      }),
      rule({ id: 'r3', action: { kind: 'goTo', section: 'waferPrep', label: 'Go to wafer prep' } }),
    ];
    const result = parse(rules);
    expect(result.success).toBe(true);
    expect(result.data?.steps[0].rules).toHaveLength(3);
  });

  it('rejects a rule without a message, with an unknown operator or an extra key', () => {
    expect(parse([rule({ message: ' ' })]).success).toBe(false);
    expect(parse([rule({ operator: 'regex' })]).success).toBe(false);
    expect(parse([rule({ extra: 1 })]).success).toBe(false);
  });

  it('accepts a linked field and rejects unknown link keys', () => {
    const linked = (linkedTo: unknown) =>
      createFormSchemaInput.safeParse({ name: 'F', steps: [{ id: 's', title: 'S', fields: [{ id: 'a', type: 'text', label: 'A', linkedTo }] }] });
    expect(linked({ ref: 'waferPrep.x.y', source: 'Wafer prep', unit: 'um', when: [{ field: 'start.b.c', operator: 'eq', value: 1 }] }).success).toBe(true);
    expect(linked({ ref: 'waferPrep.x.y', source: 'Wafer prep', extra: 1 }).success).toBe(false);
  });

  it('rejects duplicate ids and unknown or non-group anchors', () => {
    expect(messages([rule(), rule()])).toContain('Rule ID "r1" is used more than once in this step');
    expect(messages([rule({ field: 'nope' })])).toContain('Rule "r1" is on unknown field "nope"');
    expect(messages([rule({ field: 'street.x' })])).toContain('Rule "r1" reads a row of "street", which is not a group');
  });
});
