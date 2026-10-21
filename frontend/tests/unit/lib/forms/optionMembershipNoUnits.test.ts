import { describe, it, expect } from 'vitest';
import { checkOptionMembership } from '@/lib/forms/optionMembership';
import type { FormField } from '@/lib/forms/types';

describe('checkOptionMembership for a unit field without units', () => {
  it('flags any unit when the field lists no units', () => {
    const errors: Record<string, string> = {};
    checkOptionMembership({ id: 'u', type: 'unit', label: 'U' } as unknown as FormField, { value: 1, unit: 'mm' }, errors, 'k');
    expect(errors.k).toBe('U has an invalid value');
  });
});
