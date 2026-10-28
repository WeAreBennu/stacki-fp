// Shown by FormFill when the schema/draft fetch fails. Keyed by an explicit
// kind, not by comparing displayed copy, so a reworded message can't
// silently drop the "back to your forms" link.

import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export type FormLoadErrorKind = 'not-found' | 'forbidden' | 'failed';

const MESSAGES: Record<FormLoadErrorKind, string> = {
  'not-found': 'Form not found',
  forbidden: 'You do not have access to this form',
  failed: 'Failed to load form',
};

export function FormLoadError({ kind }: { kind: FormLoadErrorKind }) {
  return (
    <div className="mx-auto max-w-2xl p-8">
      <Alert variant="destructive" className="rounded-md border-destructive bg-accent">
        <CircleAlert className="size-4" aria-hidden="true" />
        <AlertDescription>
          {MESSAGES[kind]}
          {kind === 'forbidden' && (
            <>
              {' '}
              <a href="/forms" className="font-semibold underline underline-offset-4">
                Back to your forms
              </a>
            </>
          )}
        </AlertDescription>
      </Alert>
    </div>
  );
}
