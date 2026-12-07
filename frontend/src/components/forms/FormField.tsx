import type { ReactNode } from 'react';
import { FieldHelp } from './FieldHelp';
import { FieldError } from './FieldError';
import { fieldLabel, fieldStack, requiredMark } from './fieldStyles';

interface FormFieldProps {
  label: string;
  name: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  children: ReactNode;
}

export default function FormField({ label, name, required, helpText, error, children }: FormFieldProps) {
  return (
    <div className={fieldStack}>
      <div className="flex items-center gap-2">
        <label htmlFor={name} className={fieldLabel}>
          {label} {required && <span aria-label="required" className={requiredMark}>*</span>}
        </label>
        {helpText && <FieldHelp label={label} text={helpText} />}
      </div>
      {children}
      {error && (
        <FieldError id={`${name}-error`} role="alert">
          {error}
        </FieldError>
      )}
    </div>
  );
}

export { FormField };
