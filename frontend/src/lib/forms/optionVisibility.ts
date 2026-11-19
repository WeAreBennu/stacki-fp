// Conditional options (#117): an option with showIf is available only while
// its condition holds. Otherwise it is hidden, or shown greyed out with its
// reason (whenUnavailable 'disable'). The runner clears a chosen option once
// it is unavailable and says why; the server refuses it at submit.
import { evaluateConditions } from './conditionalLogic';
import type { EvaluationContext, FormField, SelectOption } from './types';

export interface ShownOption {
  option: SelectOption;
  available: boolean;
}

export interface OptionClearing {
  value: unknown;
  removed: SelectOption[];
}

const DEFAULT_REASON = 'It is not available with your other answers.';

export const unavailableReason = (option: SelectOption): string => option.unavailableMessage ?? DEFAULT_REASON;

export function availableOptions(field: Pick<FormField, 'options'>, context: EvaluationContext): SelectOption[] {
  return (field.options ?? []).filter((option) => evaluateConditions(option.showIf, context));
}

// The options the field lists: available ones, and unavailable ones that are
// shown disabled. Hidden options are left out.
export function shownOptions(field: Pick<FormField, 'options'>, context: EvaluationContext): ShownOption[] {
  return (field.options ?? [])
    .map((option) => ({ option, available: evaluateConditions(option.showIf, context) }))
    .filter(({ option, available }) => available || option.whenUnavailable === 'disable');
}

// Chosen options of `field` that `available` does not offer. Values that are
// not options at all are left to the option membership check.
function unavailableChoices(field: FormField, value: unknown, available: readonly SelectOption[]): SelectOption[] {
  const chosen = new Set(Array.isArray(value) ? value : [value]);
  const offered = new Set(available.map((option) => option.value));
  return (field.options ?? []).filter((option) => chosen.has(option.value) && !offered.has(option.value));
}

export function clearUnavailableOptions(
  field: FormField,
  value: unknown,
  available: readonly SelectOption[],
): OptionClearing {
  const removed = unavailableChoices(field, value, available);
  if (removed.length === 0) return { value, removed };
  const gone = new Set(removed.map((option) => option.value));
  const next = Array.isArray(value) ? value.filter((v) => !gone.has(v)) : null;
  return { value: next, removed };
}

export function clearedOptionsMessage(field: FormField, removed: readonly SelectOption[]): string {
  const parts = removed.map((option) => `"${option.label}" was cleared. ${unavailableReason(option)}`);
  return `${field.label}: ${parts.join(' ')}`;
}

export function checkUnavailableOptions(
  field: FormField,
  value: unknown,
  context: EvaluationContext,
  errors: Record<string, string>,
  key: string,
): void {
  const [first] = unavailableChoices(field, value, availableOptions(field, context));
  if (!first) return;
  const reason = first.unavailableMessage ?? `"${first.label}" is not available with your other answers.`;
  errors[key] = `${field.label}: ${reason}`;
}
