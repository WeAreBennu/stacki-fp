import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
        {helpText && (
          <Tooltip>
            <TooltipTrigger
              aria-label="Help"
              className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <Info className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{helpText}</p>
            </TooltipContent>
          </Tooltip>
        )}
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
