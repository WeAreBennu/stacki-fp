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
  onChange: (value: UnitFieldValue) => void;
  error?: string;
  // Also invalid without an error of its own (a failing rule).
  invalid?: boolean;
  // The id of the rule messages under the field, when it has any.
  describedBy?: string;
  disabled?: boolean;
}

export function UnitConverter({ field, value, onChange, error, invalid, describedBy, disabled }: UnitConverterProps) {
  const units = field.units || [];
  // No unit is preselected: the user always picks one (no guessing)
  const current = value || { value: '', unit: '' };
  const numericValue = current.value === '' || current.value === null ? null : Number(current.value);
  const conversions = useUnitConversion(numericValue, current.unit, units);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          type="number"
          value={current.value}
          onChange={e => onChange({ ...current, value: e.target.value ? Number(e.target.value) : '' })}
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
