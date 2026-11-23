// Single-island composition: RequireAuth + FlowRunner in one .tsx file so
// Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { draftSavedHref } from '@/lib/flows/draftSaved';

// Save Draft leaves for submission history, which confirms the save.
function leaveAfterDraftSaved(): void {
  window.location.assign(draftSavedHref('/submissions'));
}

export function BuildSheetPage() {
  return (
    <RequireAuth>
      <FlowRunner onDraftSaved={leaveAfterDraftSaved} />
    </RequireAuth>
  );
}
