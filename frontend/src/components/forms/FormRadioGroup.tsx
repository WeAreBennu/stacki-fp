import { FormField } from './FormField';
import { RadioGroup } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

interface FormRadioGroupProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  required?: boolean;
  helpText?: string;
  error?: string;
}

export function FormRadioGroup({
  label,
  name,
  value,
  onChange,
  options,
  required,
  helpText,
  error,
}: FormRadioGroupProps) {
  return (
    <FormField label={label} name={name} required={required} helpText={helpText} error={error}>
      <div className="flex gap-4">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              value={option.value}
              checked={value === option.value}
              onChange={(e) => onChange(e.target.value)}
              className="w-4 h-4 border-2 border-input text-primary focus:ring-2 focus:ring-ring"
            />
            <span className="text-sm capitalize">{option.label}</span>
          </label>
        ))}
      </div>
    </FormField>
  );
}
