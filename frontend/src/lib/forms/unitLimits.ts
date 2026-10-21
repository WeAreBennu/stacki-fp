// Min/max of a unit field. Each limit is stored with its own unit
// (validation.minUnit / maxUnit; a limit saved before that is in the first
// listed unit). The entered value and the limit are both converted to the
// field's base unit before comparing, and the message shows the limit in the
// unit the user picked: "at least 45 um (1.77 mil)".

import type { FormField, UnitOption } from './types';
import { convertBetweenUnits, formatWithSignificantFigures } from './unitConversions';
import { numberOf } from './unitValues';

export const SELECT_UNIT_MESSAGE = 'Select a unit of measurement';

const factorOf = (unit: UnitOption) => unit.conversionFactor ?? 1;

function limitText(limit: number, limitUnit: UnitOption, picked: UnitOption): string {
  const text = `${limit} ${limitUnit.value}`;
  if (limitUnit.value === picked.value) return text;
  const converted = convertBetweenUnits(limit, factorOf(limitUnit), factorOf(picked));
  return `${text} (${formatWithSignificantFigures(converted, 3)} ${picked.value})`;
}

// The error for a unit field's value, or undefined when it is fine or empty.
export function checkUnitField(field: FormField, stored: unknown): string | undefined {
  const parts: { value?: unknown; unit?: unknown } =
    typeof stored === 'object' && stored !== null ? stored : { value: stored };
  const amount = numberOf(parts.value);
  if (amount === null) return undefined;

  const units = field.units ?? [];
  const picked = units.find(u => u.value === parts.unit);
  if (!picked) return SELECT_UNIT_MESSAGE;

  const v = field.validation ?? {};
  const unitOf = (name: string | undefined) => units.find(u => u.value === name) ?? units[0];
  const inBase = amount * factorOf(picked);

  if (v.min !== undefined) {
    const unit = unitOf(v.minUnit);
    if (inBase < v.min * factorOf(unit)) {
      return v.minMessage || `${field.label} must be at least ${limitText(v.min, unit, picked)}`;
    }
  }
  if (v.max !== undefined) {
    const unit = unitOf(v.maxUnit);
    if (inBase > v.max * factorOf(unit)) {
      return v.maxMessage || `${field.label} must be at most ${limitText(v.max, unit, picked)}`;
    }
  }
  return undefined;
}
