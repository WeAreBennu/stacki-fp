// The order's default unit of measurement, asked in Start > Measurements. It
// is only what an empty unit field shows: the unit is saved with the number
// once one is entered, so changing the default later never changes an answer.
import type { FormField } from '@/lib/forms/types';
import type { FlowScope } from './types';

export const DEFAULT_UNIT_STEP = 'measurements';
export const DEFAULT_UNIT_FIELD = 'default_unit';

// The default unit for this field, or undefined when none was picked, the
// field always asks for its own unit, or it does not offer the default.
export function defaultUnitFor(
  field: Pick<FormField, 'units' | 'ownUnit'>,
  start: FlowScope['start'] | undefined,
): string | undefined {
  if (field.ownUnit) return undefined;
  const picked: unknown = start?.[DEFAULT_UNIT_STEP]?.[DEFAULT_UNIT_FIELD];
  return field.units?.find((unit) => unit.value === picked)?.value;
}
