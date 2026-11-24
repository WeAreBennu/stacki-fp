// The inputs of the company form (#198), in fieldsets: the company and its
// contacts, the billing and shipping addresses, and notes. Each input has
// its label and its error tied to it; only the name is required.

import { FormInput } from '@/components/forms/FormInput';
import { FieldError } from '@/components/forms/FieldError';
import { fieldLabel, fieldStack } from '@/components/forms/fieldStyles';
import { Textarea } from '@/components/ui/textarea';
import type { FieldErrors } from '@/lib/users/accountForm';
import { COMPANY_FORM_GROUPS, type CompanyFieldSpec, type CompanyFormValues } from '@/lib/companies/companyForm';
import type { CompanyTextColumn } from '@/lib/companies/limits';

interface CompanyFormFieldsProps {
  values: CompanyFormValues;
  errors: FieldErrors;
  onChange: (name: CompanyTextColumn, value: string) => void;
}

// Ids are prefixed so they never clash with other forms on the page.
const fieldId = (name: CompanyTextColumn) => `company-${name}`;

export function CompanyFormFields({ values, errors, onChange }: CompanyFormFieldsProps) {
  const renderLong = ({ name, label }: CompanyFieldSpec) => (
    <div key={name} className={fieldStack}>
      <label htmlFor={fieldId(name)} className={fieldLabel}>
        {label}
      </label>
      <Textarea
        id={fieldId(name)}
        value={values[name]}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${fieldId(name)}-error` : undefined}
        onChange={(event) => onChange(name, event.target.value)}
      />
      {errors[name] && <FieldError id={`${fieldId(name)}-error`} role="alert">{errors[name]}</FieldError>}
    </div>
  );

  const renderField = (field: CompanyFieldSpec) =>
    field.multiline ? (
      renderLong(field)
    ) : (
      <FormInput
        key={field.name}
        name={fieldId(field.name)}
        label={field.label}
        type={field.type ?? 'text'}
        required={field.name === 'name'}
        autoComplete="off"
        value={values[field.name]}
        error={errors[field.name]}
        onChange={(value) => onChange(field.name, String(value))}
      />
    );

  return (
    <>
      {COMPANY_FORM_GROUPS.map((group) => (
        <fieldset key={group.legend} className="flex flex-col gap-4">
          <legend className="mb-2 text-sm font-semibold">{group.legend}</legend>
          <div className="grid gap-4 sm:grid-cols-2">{group.fields.map(renderField)}</div>
        </fieldset>
      ))}
    </>
  );
}
