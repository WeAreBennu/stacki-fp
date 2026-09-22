// Single-island composition: RequireAuth + AvailableForms in one .tsx file
// so Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { AvailableForms } from './AvailableForms';

export function AvailableFormsPage() {
  return (
    <RequireAuth>
      <AvailableForms />
    </RequireAuth>
  );
}
