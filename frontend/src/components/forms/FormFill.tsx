// Fill out a real, previously-created form schema and submit it.
// Fetches the schema (and any in-progress draft) by id, then delegates to
// MultiStepForm for navigation/validation/autosave, wiring its onSubmit to
// the real submit API.

import { useState, useEffect } from 'react';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { pageHeader, pageTitle } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { MultiStepForm } from './MultiStepForm';
import { FormLoadError, type FormLoadErrorKind } from './FormLoadError';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import type { FormSchema, FormDraft } from '@/lib/forms/types';

interface FormFillProps {
  formId: string;
}

export function FormFill({ formId }: FormFillProps) {
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [draft, setDraft] = useState<FormDraft | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<FormLoadErrorKind | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const schemaResponse = await authFetch(`/api/forms/${formId}`);
        if (!schemaResponse.ok) {
          if (schemaResponse.status === 404) setErrorKind('not-found');
          else if (schemaResponse.status === 403) setErrorKind('forbidden');
          else setErrorKind('failed');
          return;
        }
        setSchema(await schemaResponse.json());

        const draftResponse = await authFetch(`/api/forms/${formId}/draft`);
        if (draftResponse.ok) {
          const { draft: existingDraft } = await draftResponse.json();
          if (existingDraft) setDraft(existingDraft);
        }
      } catch {
        setErrorKind('failed');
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
    return <div className="p-8 text-center text-sm text-muted-foreground">Loading form...</div>;
  }

  if (errorKind) {
    return <FormLoadError kind={errorKind} />;
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <Alert className="rounded-md border-success bg-card [&>svg]:text-success">
          <CircleCheck className="size-4" aria-hidden="true" />
          <AlertDescription>Form submitted successfully!</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!schema) return null;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:px-8">
      <div className={pageHeader}>
        <h1 className={pageTitle}>{schema.name}</h1>
        {schema.documentNumber && (
          <p className="font-mono text-xs text-muted-foreground">
            Document No: {formatDocumentReference({
              document_number: schema.documentNumber,
              document_revision: schema.documentRevision ?? null,
            })}
          </p>
        )}
      </div>
      {/* ITAR-controlled data is out of scope for the portal (no encryption,
          no export controls), so it is sent to QP some other way. */}
      <aside
        aria-label="ITAR-controlled data"
        className="flex items-stretch overflow-hidden rounded-md border border-border bg-card text-sm"
      >
        <div className="grid place-items-center bg-highlight px-3 text-highlight-foreground">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </div>
        <p className="px-4 py-3">
          <strong className="font-semibold">Do not enter ITAR-controlled data in this form.</strong> If any of it is ITAR
          controlled, send it to QP separately, outside this portal.
        </p>
      </aside>
      <MultiStepForm schema={schema} draft={draft} onSubmit={handleSubmit} />
    </div>
  );
}
