// Picks one field's rule results out of a step's, for display under it. A row
// result names its row ("Row 2: ..."), since it shows under the whole group.
import type { RuleResult } from './ruleTypes';

const ROW_KEY = /^\[(\d+)\]\./;

export function fieldNotices(results: readonly RuleResult[], fieldId: string): RuleResult[] {
  return results.flatMap((result) => {
    if (result.key === fieldId) return [result];
    if (!result.key.startsWith(`${fieldId}[`)) return [];
    const row = ROW_KEY.exec(result.key.slice(fieldId.length));
    return row ? [{ ...result, message: `Row ${Number(row[1]) + 1}: ${result.message}` }] : [];
  });
}

export const hasRuleErrors = (results: readonly RuleResult[]): boolean =>
  results.some((result) => result.severity === 'error');
