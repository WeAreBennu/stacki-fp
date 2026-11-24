// /admin/companies as one island: RequireAuth (admins only, as for users)
// around the company list, so Astro sees one client:load component.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { CompanyList } from './CompanyList';

export function CompaniesPage() {
  return (
    <RequireAuth allowedRoles={['admin']}>
      <CompanyList />
    </RequireAuth>
  );
}
