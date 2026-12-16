// Unit dropdown for a unit-typed field

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { UnitOption } from '@/lib/forms/types';

interface UnitSelectProps {
  units: UnitOption[];
  value: string;
  onChange: (unit: string) => void;
  disabled?: boolean;
  label?: string;
}

export function UnitSelect({ units, value, onChange, disabled, label = 'Unit' }: UnitSelectProps) {
  return (
    // items: the closed select shows the label (µm), not the stored value (um)
    <Select items={units} value={value} onValueChange={unit => unit && onChange(unit)} disabled={disabled}>
      <SelectTrigger className="w-24 shrink-0" aria-label={label}>
        <SelectValue placeholder="Unit" />
      </SelectTrigger>
      <SelectContent>
        {units.map(unit => (
          <SelectItem key={unit.value} value={unit.value}>
            {unit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
