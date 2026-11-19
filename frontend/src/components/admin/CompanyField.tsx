// The company of a user in the Edit user dialog. Free text for now; kept as
// its own component so the company picker (#198) can replace it in one place.

import { FormInput } from '@/components/forms/FormInput';

interface CompanyFieldProps {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

export function CompanyField({ id, value, error, onChange }: CompanyFieldProps) {
  return (
    <FormInput name={id} label="Company" autoComplete="off" value={value} error={error} onChange={(next) => onChange(String(next))} />
  );
}
