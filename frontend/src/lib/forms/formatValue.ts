// A stored answer as short text: "7 mil" for a unit value, "a, b" for a list.
import { isUnitValue } from './unitValues';

const UNIT_LABELS: Record<string, string> = { um: 'µm' };

export function formatValue(value: unknown): string {
  if (isUnitValue(value)) return `${value.value} ${UNIT_LABELS[value.unit] ?? value.unit}`;
  if (Array.isArray(value)) return value.map(String).join(', ');
  return String(value);
}
