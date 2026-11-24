// Loads the active companies a company picker offers (#198), and adds the
// user's current company when it is no longer active, so it stays shown.

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { CompanyOption, CompanyRef } from '@/lib/companies/types';

export interface CompanyOptions {
  options: CompanyOption[];
  // A line to show under the picker while loading or after a failure.
  status?: string;
}

export function withCurrent(options: CompanyOption[], current: CompanyRef | null | undefined): CompanyOption[] {
  if (!current || options.some((option) => option.id === current.id)) return options;
  return [...options, { id: current.id, name: current.name, is_active: current.is_active }];
}

export function useCompanyOptions(current?: CompanyRef | null): CompanyOptions {
  const [options, setOptions] = useState<CompanyOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    authFetch('/api/companies?active=true')
      .then(async (response) => {
        if (!response.ok) throw new Error('Failed to load companies');
        setOptions(await response.json());
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) return { options: withCurrent([], current), status: 'Could not load the companies. Close and try again.' };
  if (options === null) return { options: withCurrent([], current), status: 'Loading companies...' };
  return { options: withCurrent(options, current) };
}
