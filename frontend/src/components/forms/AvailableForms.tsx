// Lists the forms the signed-in user can open and fill out. GET /api/forms
// is already scoped server-side (permissionsService.ts) - a client only
// gets back forms they've been granted access to; admin/developer see all.

import { useState, useEffect } from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { authFetch } from '@/lib/db/authFetch';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';

interface AvailableForm {
  id: string;
  slug: string;
  name: string;
  description?: string;
  documentNumber?: string;
  documentRevision?: string;
}

const page = 'mx-auto flex max-w-[880px] flex-col gap-8 px-4 py-8 sm:px-8';

export function AvailableForms() {
  const [schemas, setSchemas] = useState<AvailableForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const response = await authFetch('/api/forms');
        if (!response.ok) throw new Error('Failed to load forms');
        const data = await response.json();
        setSchemas(data.schemas || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load forms');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <PageSkeleton label="Loading build sheets..." kind="cards" heading />
    );
  }

  if (error) {
    return (
      <div className={page}>
        <Alert variant="destructive" className="rounded-md border-destructive bg-accent">
          <CircleAlert className="size-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={page}>
      <div className={pageHeader}>
        <div>
          <p className={eyebrow}>Client</p>
          <h1 className={pageTitle}>Build sheets</h1>
        </div>
      </div>

      {schemas.length === 0 ? (
        <p className="border-y-2 border-border-strong px-4 py-10 text-center text-sm text-muted-foreground">
          No build sheets yet. QP will add yours when your account is set up.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {schemas.map(schema => (
            <a
              key={schema.id}
              href={`/forms/${schema.slug}`}
              className="block rounded-lg border border-border bg-card text-card-foreground transition-colors duration-150 hover:border-primary hover:bg-accent"
            >
              <div className="flex flex-col gap-1.5 p-6">
                <div className="text-title-4">{schema.name}</div>
                {schema.description && (
                  <p className="text-sm text-muted-foreground">{schema.description}</p>
                )}
              </div>
              {schema.documentNumber && (
                <p className="-mt-2 px-6 pb-6 font-mono text-xs text-muted-foreground">
                  {formatDocumentReference({
                    document_number: schema.documentNumber,
                    document_revision: schema.documentRevision ?? null,
                  })}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
