// Fill out a real, previously-created form schema and submit it.
// Fetches the schema (and any in-progress draft) by id, then delegates to
// MultiStepForm for navigation/validation/autosave, wiring its onSubmit to
// the real submit API.

import { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { authFetch } from '@/lib/db/authFetch';
import { MultiStepForm } from './MultiStepForm';
import type { FormSchema, FormDraft } from '@/lib/forms/types';

interface FormFillProps {
  formId: string;
}

const ACCESS_DENIED = 'You do not have access to this form';

export function FormFill({ formId }: FormFillProps) {
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [draft, setDraft] = useState<FormDraft | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const schemaResponse = await authFetch(`/api/forms/${formId}`);
        if (!schemaResponse.ok) {
          if (schemaResponse.status === 404) throw new Error('Form not found');
          if (schemaResponse.status === 403) throw new Error(ACCESS_DENIED);
          throw new Error('Failed to load form');
        }
        setSchema(await schemaResponse.json());

        const draftResponse = await authFetch(`/api/forms/${formId}/draft`);
        if (draftResponse.ok) {
          const { draft: existingDraft } = await draftResponse.json();
          if (existingDraft) setDraft(existingDraft);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load form');
      } finally {
        setLoading(false);
      }
    })();
  }, [formId]);

  const handleSubmit = async (data: Record<string, Record<string, any>>) => {
    const response = await authFetch(`/api/forms/${formId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const message = body.error || 'Failed to submit form';
      const details = body.details
        ? Object.values(body.details as Record<string, string>).join('; ')
        : null;
      throw new Error(details ? `${message}: ${details}` : message);
    }

    setSubmitted(true);
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading form...</div>;
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">
            {error}
            {error === ACCESS_DENIED && (
              <>
                {' '}
                <a href="/forms" className="underline">
                  Back to your forms
                </a>
              </>
            )}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <Alert className="bg-green-50 border-green-200">
          <AlertDescription className="text-green-900">Form submitted successfully!</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!schema) return null;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-2xl font-bold">{schema.name}</h1>
      {/* ITAR-controlled data is out of scope for the portal (no encryption,
          no export controls), so it is sent to QP some other way. */}
      <aside aria-label="ITAR-controlled data" className="rounded-md border border-border bg-card p-3 text-sm">
        <strong>Do not enter ITAR-controlled data in this form.</strong> If any of it is ITAR
        controlled, send it to QP separately, outside this portal.
      </aside>
      <MultiStepForm schema={schema} draft={draft} onSubmit={handleSubmit} />
    </div>
  );
}
