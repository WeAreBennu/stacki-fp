// The company of a user in the Edit user dialog: picked from the active
// companies (#198). Required for a client, optional for staff.

import type { CompanyRef } from '@/lib/companies/types';
import { CompanyPicker } from './CompanyPicker';
import { useCompanyOptions } from './useCompanyOptions';

interface CompanyFieldProps {
  id: string;
  value: string;
  // The user's company as saved, kept as an option even when deactivated.
  current?: CompanyRef | null;
  required: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export function CompanyField({ id, value, current, required, error, onChange }: CompanyFieldProps) {
  const { options, status } = useCompanyOptions(current);
  return (
    <CompanyPicker id={id} value={value} options={options} required={required} error={error} status={status} onChange={onChange} />
  );
}
