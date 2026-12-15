// Number + unit input with a live conversion display into every other
// configured unit. Stores the same { value, unit } shape FieldRenderer's
// unit field type always has.

import { Input } from '@/components/ui/input';
import type { FormField } from '@/lib/forms/types';
import { UnitSelect } from './UnitSelect';
import { ConversionDisplay } from './ConversionDisplay';
import { useUnitConversion } from './useUnitConversion';

interface UnitFieldValue {
  value: number | string;
  unit: string;
}

interface UnitConverterProps {
  field: FormField;
  value: UnitFieldValue | undefined;
  onChange: (value: UnitFieldValue | undefined) => void;
  // Shown while the field has no number and no unit picked on it.
  defaultUnit?: string;
  error?: string;
  // Also invalid without an error of its own (a failing rule).
  invalid?: boolean;
  // The id of the rule messages under the field, when it has any.
  describedBy?: string;
  disabled?: boolean;
}

const hasNumber = (value: UnitFieldValue) => value.value !== '' && value.value !== null && value.value !== undefined;

// A number saved without a unit keeps asking for one: the default must not
// decide what an already entered number means.
function shownValue(value: UnitFieldValue | undefined, defaultUnit = ''): UnitFieldValue {
  if (!value) return { value: '', unit: defaultUnit };
  return hasNumber(value) ? value : { ...value, unit: value.unit || defaultUnit };
}

export function UnitConverter({ field, value, onChange, defaultUnit, error, invalid, describedBy, disabled }: UnitConverterProps) {
  const units = field.units || [];
  // Without a default unit none is preselected: the user picks one (no guessing)
  const current = shownValue(value, defaultUnit);
  const numericValue = current.value === '' || current.value === null ? null : Number(current.value);
  const conversions = useUnitConversion(numericValue, current.unit, units);

  // Emptying a field in the default unit clears the answer, so it follows the
  // default again if that changes.
  const changeNumber = (text: string) => {
    if (text) return onChange({ ...current, value: Number(text) });
    onChange(defaultUnit && current.unit === defaultUnit ? undefined : { ...current, value: '' });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          type="number"
          value={current.value}
          onChange={e => changeNumber(e.target.value)}
          placeholder="Value"
          aria-label={`${field.label} value`}
          disabled={disabled}
          className="flex-1 font-mono tabular-nums"
          aria-invalid={!!error || !!invalid}
          aria-describedby={describedBy}
        />
        <UnitSelect
          units={units}
          value={current.unit}
          onChange={unit => onChange({ ...current, unit })}
          disabled={disabled}
          label={`${field.label} unit`}
        />
      </div>
      <ConversionDisplay conversions={conversions} currentUnit={current.unit} />
    </div>
  );
}
