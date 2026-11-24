// A client must fill in the account page (first and last name) after their
// first magic-link sign-in before they can use /forms. Their company is set
// by the admin who creates the account (#198), so it is not asked here.
// Staff accounts are provisioned by an admin and never see that page.

import type { UserRole } from './types';

export interface CompletionFields {
  role: UserRole;
  first_name: string | null;
  last_name: string | null;
}

const filled = (value: string | null) => !!value && value.trim().length > 0;

export function isProfileComplete(profile: CompletionFields): boolean {
  if (profile.role !== 'client') return true;
  return filled(profile.first_name) && filled(profile.last_name);
}
