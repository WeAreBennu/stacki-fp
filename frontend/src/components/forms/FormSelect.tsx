import { FormField } from './FormField';

interface FormSelectProps {
  label: string;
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
  value,
  onChange,
  options,
  placeholder,
  required,
  helpText,
  error,
}: FormSelectProps) {
  return (
    <FormField label={label} required={required} helpText={helpText} error={error}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 outline-none transition-colors"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
