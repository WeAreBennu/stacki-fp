// Conditional options (#117) in the runner: the options a field lists right
// now, and a notice when they change. A chosen option that becomes
// unavailable is cleared (through onChange) and the notice says why.
import { useEffect, useRef, useState } from 'react';
import { clearUnavailableOptions, clearedOptionsMessage, shownOptions, type ShownOption } from '@/lib/forms/optionVisibility';
import type { EvaluationContext, FormField } from '@/lib/forms/types';

export interface OptionChoices {
  shown: ShownOption[];
  // True when the field has at least one conditional option.
  conditional: boolean;
  // What changed: the cleared choices and why, or how many are available.
  notice: string;
  cleared: boolean;
}

export function hasConditionalOptions(field: FormField): boolean {
  return (field.options ?? []).some((option) => option.showIf !== undefined);
}

const choicesChanged = (field: FormField, available: number, total: number): string =>
  `${field.label}: the choices changed, ${available} of ${total} available.`;

const availableOf = (shown: readonly ShownOption[]) => shown.filter((s) => s.available).map((s) => s.option);

export function useOptionChoices(
  field: FormField,
  value: unknown,
  context: EvaluationContext,
  onChange: (value: unknown) => void,
  readOnly: boolean,
): OptionChoices {
  const all = field.options ?? [];
  const conditional = hasConditionalOptions(field);
  const shown = conditional ? shownOptions(field, context) : all.map((option) => ({ option, available: true }));
  const available = availableOf(shown);
  const signature = available.map((option) => option.value).join('\n');
  const previous = useRef(signature);
  const [notice, setNotice] = useState({ text: '', cleared: false });

  useEffect(() => {
    if (!conditional) return;
    const clearing = readOnly ? { value, removed: [] } : clearUnavailableOptions(field, value, available);
    if (clearing.removed.length > 0) {
      onChange(clearing.value);
      setNotice({ text: clearedOptionsMessage(field, clearing.removed), cleared: true });
    } else if (previous.current !== signature) {
      setNotice({ text: choicesChanged(field, available.length, all.length), cleared: false });
    }
    previous.current = signature;
  }, [signature, value]);

  return { shown, conditional, notice: notice.text, cleared: notice.cleared };
}
