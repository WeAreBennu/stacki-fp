// Sends one PATCH for a submission edit and classifies the outcome, so the
// dialog can show a conflict (409), an error, or the saved submission.

import { authFetch } from '@/lib/db/authFetch';
import { formDataErrorsOf, type FormDataErrors } from '@/lib/submissions/formDataErrors';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export type SubmissionUpdateResult =
  | { kind: 'saved'; submission: SubmissionWithUser }
  | { kind: 'conflict'; current: SubmissionWithUser; message: string }
  // fieldErrors: which answers were refused, when the server says so.
  | { kind: 'error'; message: string; fieldErrors: FormDataErrors };

const FALLBACK_ERROR = 'Failed to update submission';

export async function requestSubmissionUpdate(
  id: string,
  payload: Record<string, unknown>
): Promise<SubmissionUpdateResult> {
  try {
    const response = await authFetch(`/api/submissions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json();

    if (response.status === 409) {
      return {
        kind: 'conflict',
        current: body.current,
        message: body.error || 'This submission was modified since you loaded it.',
      };
    }
    if (!response.ok) {
      return { kind: 'error', message: body.error || FALLBACK_ERROR, fieldErrors: formDataErrorsOf(body.details) };
    }
    return { kind: 'saved', submission: body };
  } catch (err) {
    return { kind: 'error', message: err instanceof Error ? err.message : FALLBACK_ERROR, fieldErrors: {} };
  }
}
