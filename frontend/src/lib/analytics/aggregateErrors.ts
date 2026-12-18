import type { FieldErrorStat, ValidationErrorStat, ValidationEventRow } from './types';

export function summarizeValidationErrors(
  events: ValidationEventRow[],
  limit: number,
): { topErrors: ValidationErrorStat[]; fieldErrors: FieldErrorStat[] } {
  const byPair = new Map<string, ValidationErrorStat>();
  for (const event of events) {
    const key = `${event.field_key}\0${event.error_message}`;
    const existing = byPair.get(key);
    if (existing) existing.count += 1;
    else byPair.set(key, { fieldKey: event.field_key, errorMessage: event.error_message, count: 1 });
  }

  const topErrors = [...byPair.values()]
    .sort((a, b) => b.count - a.count || a.fieldKey.localeCompare(b.fieldKey) || a.errorMessage.localeCompare(b.errorMessage))
    .slice(0, limit);

  const byField = new Map<string, { count: number; topCount: number; topMessage: string }>();
  for (const pair of byPair.values()) {
    const existing = byField.get(pair.fieldKey);
    if (!existing) {
      byField.set(pair.fieldKey, { count: pair.count, topCount: pair.count, topMessage: pair.errorMessage });
    } else {
      existing.count += pair.count;
      const isHigher = pair.count > existing.topCount;
      const isEarlierTie = pair.count === existing.topCount && pair.errorMessage.localeCompare(existing.topMessage) < 0;
      if (isHigher || isEarlierTie) {
        existing.topCount = pair.count;
        existing.topMessage = pair.errorMessage;
      }
    }
  }

  const fieldErrors = [...byField.entries()]
    .map(([fieldKey, info]) => ({ fieldKey, count: info.count, topMessage: info.topMessage }))
    .sort((a, b) => b.count - a.count || a.fieldKey.localeCompare(b.fieldKey))
    .slice(0, limit);

  return { topErrors, fieldErrors };
}
