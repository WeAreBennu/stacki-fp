// Picks a user's company from the list (#198): a labelled native select, so
// keyboard and screen reader use come from the browser. Only active
// companies are offered; a user's current company that was deactivated is
// kept as an option, marked, so opening the form never changes it.

import { ChevronDown } from 'lucide-react';
import { FieldError } from '@/components/forms/FieldError';
import { fieldLabel, fieldStack, requiredMark } from '@/components/forms/fieldStyles';
import { fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
import type { CompanyOption } from '@/lib/companies/types';

interface CompanyPickerProps {
  id: string;
  // The chosen company id; '' for none.
  value: string;
  options: readonly CompanyOption[];
  required: boolean;
  error?: string;
  // Set while the companies load or failed to load.
  status?: string;
  disabled?: boolean;
  onChange: (companyId: string) => void;
}

const optionLabel = (option: CompanyOption) => (option.is_active ? option.name : `${option.name} (deactivated)`);

export function CompanyPicker({ id, value, options, required, error, status, disabled, onChange }: CompanyPickerProps) {
  const describedBy = [status && `${id}-status`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={fieldStack}>
      <label htmlFor={id} className={fieldLabel}>
        Company{' '}
        {required ? (
          <span aria-label="required" className={requiredMark}>*</span>
        ) : (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className={cn(fieldClass, 'w-full appearance-none pr-8 text-foreground disabled:cursor-not-allowed disabled:opacity-50')}
        >
          <option value="">{required ? 'Choose a company' : 'No company'}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {optionLabel(option)}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2" />
      </div>
      {status && (
        <p id={`${id}-status`} className="text-xs text-muted-foreground">
          {status}
        </p>
      )}
      {error && (
        <FieldError id={`${id}-error`} role="alert">
          {error}
        </FieldError>
      )}
    </div>
  );
}
