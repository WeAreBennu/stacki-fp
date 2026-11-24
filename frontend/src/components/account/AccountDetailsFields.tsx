// The editable account fields (names, company, job title) as labelled
// inputs, each with its error tied to it. Used by the first-time account
// step and by My account.

import { FormInput } from '@/components/forms/FormInput';
import { ACCOUNT_FIELDS, type AccountField, type AccountFieldSpec, type AccountValues, type FieldErrors } from '@/lib/users/accountForm';

interface AccountDetailsFieldsProps {
  values: AccountValues;
  errors: FieldErrors;
  onChange: (name: AccountField, value: string) => void;
}

export function AccountDetailsFields({ values, errors, onChange }: AccountDetailsFieldsProps) {
  const renderField = (field: AccountFieldSpec) => (
    <FormInput
      key={field.name}
      name={field.name}
      label={field.label}
      required={field.required}
      autoComplete={field.autoComplete}
      value={values[field.name]}
      error={errors[field.name]}
      onChange={(value) => onChange(field.name, String(value))}
    />
  );

  return (
    <>
      {/* First and last name side by side from sm, then company and job title. */}
      <div className="grid gap-4 sm:grid-cols-2">{ACCOUNT_FIELDS.slice(0, 2).map(renderField)}</div>
      {ACCOUNT_FIELDS.slice(2).map(renderField)}
    </>
  );
}
