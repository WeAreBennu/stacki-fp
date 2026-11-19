import { describe, it, expect } from 'vitest';
import { evaluateConditions } from '@/lib/forms/conditionalLogic';
import { createFormSchemaInput } from '@/lib/forms/validation';
import type { EvaluationContext, GroupCondition } from '@/lib/forms/types';

const ctx = (rows: unknown, extra: Record<string, unknown> = {}): EvaluationContext => ({
  formData: { wafers: { rows, ...extra } },
  currentStep: 0,
});

const anyRow = (child: string, operator: GroupCondition['operator'], value: unknown): GroupCondition => ({
  field: 'wafers.rows',
  aggregate: { kind: 'anyRow', child },
  operator,
  value,
});
const allRows = (child: string, operator: GroupCondition['operator'], value: unknown): GroupCondition => ({
  field: 'wafers.rows',
  aggregate: { kind: 'allRows', child },
  operator,
  value,
});
const sumOf = (child: string, operator: GroupCondition['operator'], value: unknown): GroupCondition => ({
  field: 'wafers.rows',
  aggregate: { kind: 'sumOf', child },
  operator,
  value,
});

describe('anyRow', () => {
  it('is true when some row matches the inner condition', () => {
    const c = ctx([{ size: '4' }, { size: '6' }]);
    expect(evaluateConditions([anyRow('size', 'eq', '6')], c)).toBe(true);
    expect(evaluateConditions([anyRow('size', 'eq', '8')], c)).toBe(false);
  });

  it('ignores rows where the child is absent', () => {
    expect(evaluateConditions([anyRow('size', 'neq', '4')], ctx([{}, { size: '4' }]))).toBe(false);
  });
});

describe('allRows', () => {
  it('is true when every non-empty row matches', () => {
    expect(evaluateConditions([allRows('size', 'eq', '4')], ctx([{ size: '4' }, { size: '4' }]))).toBe(true);
    expect(evaluateConditions([allRows('size', 'eq', '4')], ctx([{ size: '4' }, { size: '6' }]))).toBe(false);
  });

  it('skips empty rows and is false when there are no rows at all', () => {
    expect(evaluateConditions([allRows('size', 'eq', '4')], ctx([{ size: '4' }, {}]))).toBe(true);
    expect(evaluateConditions([allRows('size', 'eq', '4')], ctx([{}]))).toBe(false);
    expect(evaluateConditions([allRows('size', 'eq', '4')], ctx(undefined))).toBe(false);
  });
});

describe('sumOf', () => {
  it('compares the sum of a numeric child with eq, gt, gte, lt and lte', () => {
    const c = ctx([{ qty: 2 }, { qty: '3' }, {}]);
    expect(evaluateConditions([sumOf('qty', 'eq', 5)], c)).toBe(true);
    expect(evaluateConditions([sumOf('qty', 'gt', 4)], c)).toBe(true);
    expect(evaluateConditions([sumOf('qty', 'gte', 5)], c)).toBe(true);
    expect(evaluateConditions([sumOf('qty', 'lt', 5)], c)).toBe(false);
    expect(evaluateConditions([sumOf('qty', 'lte', 4)], c)).toBe(false);
  });

  it('counts non-numeric or missing children as zero', () => {
    expect(evaluateConditions([sumOf('qty', 'eq', 0)], ctx([{ qty: 'x' }, {}]))).toBe(true);
  });
});

describe('group conditions in groups and in lists', () => {
  it('combines with other conditions in a ConditionGroup', () => {
    const group = {
      logic: 'AND' as const,
      rules: [
        { field: 'wafers.count', operator: 'eq', value: 'yes' },
        sumOf('qty', 'gte', 10),
      ],
    };
    const c = ctx([{ qty: 4 }, { qty: 6 }], { count: 'yes' });
    expect(evaluateConditions(group as any, c)).toBe(true);
    expect(evaluateConditions(group as any, ctx([{ qty: 1 }], { count: 'yes' }))).toBe(false);
  });

  it('survives a JSON round trip, so it can be stored with the form', () => {
    const stored = JSON.parse(JSON.stringify([anyRow('size', 'eq', '4')]));
    expect(evaluateConditions(stored, ctx([{ size: '4' }]))).toBe(true);
  });

  it('is rejected by the schema when the aggregate kind is unknown', () => {
    const result = createFormSchemaInput.safeParse({
      name: 'Form',
      steps: [
        {
          id: 's1',
          title: 'S',
          fields: [{ id: 'x', type: 'text', label: 'X', showIf: [{ field: 'a.b', aggregate: { kind: 'median', child: 'q' }, operator: 'eq', value: 1 }] }],
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('is accepted by the schema for a valid aggregate', () => {
    const result = createFormSchemaInput.safeParse({
      name: 'Form',
      steps: [
        {
          id: 's1',
          title: 'S',
          fields: [{ id: 'x', type: 'text', label: 'X', showIf: [sumOf('qty', 'gt', 1)] }],
        },
        {
          id: 'wafers',
          title: 'Wafers',
          fields: [{ id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'qty', type: 'number', label: 'Qty' }] }],
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});
