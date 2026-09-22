// Single-island composition: RequireAuth + FormFill in one .tsx file so
// Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { FormFill } from './FormFill';

interface FormFillPageProps {
  formId: string;
}

export function FormFillPage({ formId }: FormFillPageProps) {
  return (
    <RequireAuth>
      <FormFill formId={formId} />
    </RequireAuth>
  );
}
