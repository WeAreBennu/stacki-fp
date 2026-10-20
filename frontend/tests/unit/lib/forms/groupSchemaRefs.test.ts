import { describe, it, expect } from 'vitest';
import { createFormSchemaInput } from '@/lib/forms/validation';

const group = (extra: Record<string, unknown>) => ({
  id: 'rows',
  type: 'group',
  label: 'Rows',
  children: [
    { id: 'lot', type: 'text', label: 'Lot' },
    { id: 'qty', type: 'number', label: 'Qty' },
  ],
  ...extra,
});

const parse = (field: Record<string, unknown>, others: Record<string, unknown>[] = []) =>
  createFormSchemaInput.safeParse({ name: 'F', steps: [{ id: 's', title: 'S', fields: [...others, field] }] });

const messages = (r: ReturnType<typeof parse>) => (r.success ? [] : r.error.issues.map((i) => i.message));

describe('group references to its children', () => {
  it('accepts toggles, row rules and a total that name existing children and fields', () => {
    const r = parse(
      group({
        rowToggles: [{ id: 't', label: 'Same', childId: 'lot', mode: 'shared' }],
        validation: {
          sumOf: { child: 'qty', equalsField: 'total' },
          rows: [{ aggregate: { kind: 'anyRow', child: 'lot' }, operator: 'eq', value: 'A' }],
        },
      }),
      [{ id: 'total', type: 'number', label: 'Total' }]
    );
    expect(r.success).toBe(true);
  });

  it('rejects a toggle, a row rule or a total on a missing child', () => {
    const r = parse(
      group({
        rowToggles: [{ id: 't', label: 'Same', childId: 'gone', mode: 'shared' }],
        validation: {
          sumOf: { child: 'nope', equalsField: 'total' },
          rows: [{ aggregate: { kind: 'anyRow', child: 'missing' }, operator: 'eq', value: 'A' }],
        },
      }),
      [{ id: 'total', type: 'number', label: 'Total' }]
    );
    expect(messages(r)).toEqual([
      'Row toggle "Same" uses a child field that does not exist: gone',
      'Row rule 1 uses a child field that does not exist: missing',
      'The column total uses a child field that does not exist: nope',
    ]);
  });

  it('rejects a total that must equal a field outside the step', () => {
    const r = parse(group({ validation: { sumOf: { child: 'qty', equalsField: 'total' } } }));
    expect(messages(r)).toEqual(['Rows must add up to a field of the same step: total']);
  });
});
