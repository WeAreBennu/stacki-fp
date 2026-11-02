import { ChevronDown } from 'lucide-react';
import { FormField } from './FormField';
import { fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';

interface FormSelectProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  required?: boolean;
  helpText?: string;
  error?: string;
}

export function FormSelect({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  required,
  helpText,
  error,
}: FormSelectProps) {
  return (
    <FormField label={label} name={name} required={required} helpText={helpText} error={error}>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(fieldClass, 'w-full appearance-none pr-8 text-foreground focus-visible:border-ring')}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-foreground"
          aria-hidden="true"
        />
      </div>
    </FormField>
  );
}
