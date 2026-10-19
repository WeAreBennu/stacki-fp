import { describe, it, expect } from 'vitest';
import { firstValidOperator, isOperatorValidForType } from '@/components/dev/conditionalLogicShared';

describe('firstValidOperator', () => {
  it('returns the first operator allowed for a checkbox field', () => {
    expect(firstValidOperator('checkbox')).toBe('in');
  });

  it('returns undefined when no operator supports the field type', () => {
    expect(firstValidOperator('file')).toBeUndefined();
  });
});

describe('isOperatorValidForType', () => {
  it('rejects eq for a checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'eq')).toBe(false);
  });

  it('accepts in for a checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'in')).toBe(true);
  });
});
