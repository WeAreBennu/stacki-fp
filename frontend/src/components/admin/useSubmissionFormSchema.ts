// Loads the form schema behind a submission's editable form data (#251), so
// every field type - not just bare scalars - can render a real input. Not
// used for flow submissions, which have no single form_schema_id.

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { FormSchema } from '@/lib/forms/types';

export function useSubmissionFormSchema(formSchemaId: string | null) {
  const [schema, setSchema] = useState<FormSchema | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSchema(null);
    if (!formSchemaId) return;

    authFetch(`/api/forms/${formSchemaId}`)
      .then(async (response) => (response.ok ? ((await response.json()) as FormSchema) : null))
      // A malformed or unexpected body (e.g. a route that returned something
      // else) must not reach the editor as a schema it can't actually render.
      .then((loaded) => (loaded && Array.isArray(loaded.steps) ? loaded : null))
      .then((loaded) => !cancelled && setSchema(loaded))
      .catch(() => !cancelled && setSchema(null));

    return () => {
      cancelled = true;
    };
  }, [formSchemaId]);

  return { schema };
}
