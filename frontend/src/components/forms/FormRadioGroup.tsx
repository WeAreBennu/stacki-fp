import { FormField } from './FormField';

// A native radio in the QP look: 16px circle, Red fill with a white dot when checked.
const radioClass =
  "grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-full border border-input bg-card shadow-xs transition-colors duration-150 checked:border-primary checked:bg-primary checked:after:size-1.5 checked:after:rounded-full checked:after:bg-primary-foreground checked:after:content-[''] disabled:cursor-not-allowed disabled:opacity-50";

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
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              value={option.value}
              checked={value === option.value}
              onChange={(e) => onChange(e.target.value)}
              className={radioClass}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </FormField>
  );
}
