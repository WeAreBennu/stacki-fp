import { describe, it, expect } from 'vitest';
import { firstValidOperator, isOperatorValidForType } from '@/components/dev/conditionalLogicShared';

describe('firstValidOperator', () => {
  it('returns eq for a single (boolean) checkbox field with no options', () => {
    expect(firstValidOperator('checkbox')).toBe('eq');
  });

  it('returns in for a checkbox group field with options', () => {
    expect(firstValidOperator('checkbox', true)).toBe('in');
  });

  it('returns undefined when no operator supports the field type', () => {
    expect(firstValidOperator('file')).toBeUndefined();
  });
});

describe('isOperatorValidForType', () => {
  it('accepts eq for a single (boolean) checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'eq')).toBe(true);
  });

  it('rejects in for a single (boolean) checkbox field', () => {
    expect(isOperatorValidForType('checkbox', 'in')).toBe(false);
  });

  it('accepts in for a checkbox group field with options', () => {
    expect(isOperatorValidForType('checkbox', 'in', true)).toBe(true);
  });

  it('rejects eq for a checkbox group field with options', () => {
    expect(isOperatorValidForType('checkbox', 'eq', true)).toBe(false);
  });
});
