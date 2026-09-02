import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

interface FormInputProps {
  label: string;
  name: string;
  type?: string;
  value: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  min?: number;
  max?: number;
  step?: number;
}

export function FormInput({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required,
  helpText,
  error,
  min,
  max,
  step,
}: FormInputProps) {
  return (
    <FormField label={label} name={name} required={required} helpText={helpText} error={error}>
      <Input
        type={type}
        value={value}
        onChange={(e) =>
          type === 'number' ? onChange(Number(e.target.value)) : onChange(e.target.value)
        }
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
      />
    </FormField>
  );
}
