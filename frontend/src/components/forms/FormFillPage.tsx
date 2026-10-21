// Single-island composition: RequireAuth + FormFill (or FlowRunner) in one .tsx file so
// Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { FlowRunner } from '@/components/flows/FlowRunner';
import type { FormKind } from '@/lib/forms/types';
import { FormFill } from './FormFill';

interface FormFillPageProps {
  formId: string;
  formKind?: FormKind;
}

export function FormFillPage({ formId, formKind }: FormFillPageProps) {
  return (
    <RequireAuth>
      {formKind === 'flow' ? <FlowRunner /> : <FormFill formId={formId} />}
    </RequireAuth>
  );
}
