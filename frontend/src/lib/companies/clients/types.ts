// A company's user as its page lists them (#199): from company_members(),
// with when they last signed in (null: never).

import type { UserRole } from '@/lib/users/types';

export interface CompanyMember {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole;
  is_active: boolean;
  last_sign_in_at: string | null;
}
