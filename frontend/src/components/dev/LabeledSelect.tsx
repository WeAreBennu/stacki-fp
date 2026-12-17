// A select with a visible label that also names it: the trigger is
// labelled by the label element, so each instance has its own name source.

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface SelectOption {
  value: string;
  label: string;
}

interface LabeledSelectProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
}

export function LabeledSelect({
  id,
  label,
  value,
  options,
  placeholder,
  onChange,
}: LabeledSelectProps) {
  const labelId = `${id}-label`;
  return (
    <div className="min-w-0">
      <Label id={labelId} htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Select
        value={value}
        onValueChange={(next) => onChange(String(next ?? ""))}
      >
        <SelectTrigger
          id={id}
          aria-labelledby={labelId}
          className="w-full max-sm:min-h-11 bg-card text-sm"
        >
          <SelectValue placeholder={placeholder}>
            {options.find((o) => o.value === value)?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
