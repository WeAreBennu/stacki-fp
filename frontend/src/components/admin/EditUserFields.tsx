// The fields of the Edit user dialog: names, job title, company (picked from
// the list, required for a client) and the sign-in email, each with its
// error tied to it (aria-invalid, described by).

import { FormInput } from '@/components/forms/FormInput';
import type { FieldErrors } from '@/lib/users/accountForm';
import type { EditUserField, EditUserValues } from '@/lib/users/editUserForm';
import type { User } from '@/lib/users/types';
import { CompanyField } from './CompanyField';

interface EditUserFieldsProps {
  user: Pick<User, 'role' | 'company'>;
  values: EditUserValues;
  errors: FieldErrors;
  onChange: (name: EditUserField, value: string) => void;
}

const TEXT_FIELDS: { name: Exclude<EditUserField, 'company_id' | 'email'>; label: string }[] = [
  { name: 'first_name', label: 'First name' },
  { name: 'last_name', label: 'Last name' },
  { name: 'job_title', label: 'Job title' },
];

// Ids are prefixed so they never clash with other forms on the page.
const fieldId = (name: EditUserField) => `edit-user-${name}`;

export function EditUserFields({ user, values, errors, onChange }: EditUserFieldsProps) {
  const renderText = ({ name, label }: (typeof TEXT_FIELDS)[number]) => (
    <FormInput
      key={name}
      name={fieldId(name)}
      label={label}
      autoComplete="off"
      value={values[name]}
      error={errors[name]}
      onChange={(value) => onChange(name, String(value))}
    />
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">{TEXT_FIELDS.slice(0, 2).map(renderText)}</div>
      {renderText(TEXT_FIELDS[2])}
      <CompanyField
        id={fieldId('company_id')}
        value={values.company_id}
        current={user.company}
        required={user.role === 'client'}
        error={errors.company_id}
        onChange={(value) => onChange('company_id', value)}
      />
      <FormInput
        name={fieldId('email')}
        label="Email"
        type="email"
        autoComplete="off"
        value={values.email}
        error={errors.email}
        onChange={(value) => onChange('email', String(value))}
      />
    </>
  );
}
