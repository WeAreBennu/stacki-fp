import { describe, it, expect } from 'vitest';
import { fieldNotices, hasRuleErrors } from '@/lib/forms/ruleNotices';
import type { RuleResult } from '@/lib/forms/ruleTypes';

const result = (key: string, severity: RuleResult['severity'] = 'error'): RuleResult => ({ ruleId: 'r', key, severity, message: 'm' });

describe('fieldNotices', () => {
  it('keeps the field own results and names the row of row results', () => {
    const results = [result('lid'), result('rows[1].lid'), result('rows[x]'), result('rowsx'), result('other')];
    expect(fieldNotices(results, 'lid')).toEqual([result('lid')]);
    expect(fieldNotices(results, 'rows')).toEqual([{ ...result('rows[1].lid'), message: 'Row 2: m' }]);
  });
});

describe('hasRuleErrors', () => {
  it('is true only with an error-severity result', () => {
    expect(hasRuleErrors([result('a', 'warning')])).toBe(false);
    expect(hasRuleErrors([result('a', 'warning'), result('b')])).toBe(true);
  });
});
