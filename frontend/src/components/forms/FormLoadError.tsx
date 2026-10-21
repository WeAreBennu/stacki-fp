// Shown by FormFill when the schema/draft fetch fails. Keyed by an explicit
// kind, not by comparing displayed copy, so a reworded message can't
// silently drop the "back to your forms" link.

import { Alert, AlertDescription } from '@/components/ui/alert';

export type FormLoadErrorKind = 'not-found' | 'forbidden' | 'failed';

const MESSAGES: Record<FormLoadErrorKind, string> = {
  'not-found': 'Form not found',
  forbidden: 'You do not have access to this form',
  failed: 'Failed to load form',
};

export function FormLoadError({ kind }: { kind: FormLoadErrorKind }) {
  return (
    <div className="max-w-2xl mx-auto p-8">
      <Alert className="bg-red-50 border-red-200">
        <AlertDescription className="text-red-900">
          {MESSAGES[kind]}
          {kind === 'forbidden' && (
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
