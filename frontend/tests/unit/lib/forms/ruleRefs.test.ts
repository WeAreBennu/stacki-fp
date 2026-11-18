import { describe, it, expect } from 'vitest';
import { refsOfRule, refsOfShowIf } from '@/lib/forms/ruleRefs';

describe('ruleRefs', () => {
  it('reads condition refs from flat lists and nested groups', () => {
    expect(refsOfShowIf(undefined)).toEqual([]);
    expect(refsOfShowIf([{ field: 'a.b', operator: 'eq', value: 1 }])).toEqual(['a.b']);
    expect(refsOfShowIf({ logic: 'OR', rules: [{ field: 'a.b', operator: 'eq', value: 1 }, { logic: 'AND', rules: [{ field: 'c.d', operator: 'eq', value: 2 }] }] }))
      .toEqual(['a.b', 'c.d']);
  });

  it('lists the when refs and the operand refs of a rule, not its constants', () => {
    expect(refsOfRule({
      id: 'r', field: 'f', severity: 'error', message: 'm', operator: 'lt',
      when: [{ field: 'w.x', operator: 'eq', value: 1 }], left: { ref: 'l.y' }, right: { value: 3 },
    })).toEqual(['w.x', 'l.y']);
    expect(refsOfRule({ id: 'r', field: 'f', severity: 'error', message: 'm', operator: 'lt', right: { ref: 'g.s', aggregate: 'sum', child: 'q' } }))
      .toEqual(['g.s']);
  });
});
