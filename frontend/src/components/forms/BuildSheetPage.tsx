// Single-island composition: RequireAuth + FlowRunner in one .tsx file so
// Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { FlowRunner } from '@/components/flows/FlowRunner';

export function BuildSheetPage() {
  return (
    <RequireAuth>
      <FlowRunner />
    </RequireAuth>
  );
}
