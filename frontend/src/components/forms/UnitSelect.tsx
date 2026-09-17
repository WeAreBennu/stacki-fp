// Unit dropdown for a unit-typed field

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { UnitOption } from '@/lib/forms/types';

interface UnitSelectProps {
  units: UnitOption[];
  value: string;
  onChange: (unit: string) => void;
  disabled?: boolean;
}

export function UnitSelect({ units, value, onChange, disabled }: UnitSelectProps) {
  return (
    <Select value={value} onValueChange={unit => unit && onChange(unit)} disabled={disabled}>
      <SelectTrigger className="w-32">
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
