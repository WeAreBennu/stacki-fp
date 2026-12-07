// /admin/api-keys as one island: RequireAuth (admins only) around the key
// list, so Astro sees one client:load component.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { ApiKeyList } from './ApiKeyList';

export function ApiKeysPage() {
  return (
    <RequireAuth allowedRoles={['admin']}>
      <ApiKeyList />
    </RequireAuth>
  );
}
