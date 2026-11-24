// Whether a change to a user leaves them with a valid company (#198): a
// client always has one, and a new company must be active. Only checked
// when the company or the role changes, so an existing client without a
// company can still have their name corrected.

import type { UpdateUserInput, User } from './types';

export type CompanyRefusal = 'company_required' | 'company_inactive';

type Before = Pick<User, 'role' | 'company_id'>;

export async function companyRefusal(
  before: Before,
  changes: UpdateUserInput,
  companyAssignable: (companyId: string) => Promise<boolean>,
): Promise<CompanyRefusal | null> {
  if (changes.company_id === undefined && changes.role === undefined) return null;
  const role = changes.role ?? before.role;
  const companyId = changes.company_id === undefined ? before.company_id : changes.company_id;
  if (role === 'client' && !companyId) return 'company_required';
  if (changes.company_id && !(await companyAssignable(changes.company_id))) return 'company_inactive';
  return null;
}
