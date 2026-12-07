// Client-side "Duplicate" for a customer's own submission (Phase II SOW 3b).
// The first try never replaces a draft in progress: when the server answers
// 'draft_exists' the caller asks the user, then calls replace().

import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';

const FAILED = 'Failed to create a new draft from this submission';

export function useDuplicateSubmission(reference: string, onDuplicated: (formSlug: string) => void) {
  const [duplicating, setDuplicating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingReplace, setConfirmingReplace] = useState(false);

  const post = async (replaceDraft: boolean) => {
    setDuplicating(true);
    setError(null);
    setConfirmingReplace(false);
    try {
      const response = await authFetch(`/api/submissions/mine/${reference}/duplicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replaceDraft }),
      });
      const body = await response.json().catch(() => null);
      if (response.status === 409 && body?.code === 'draft_exists') {
        setConfirmingReplace(true);
        setDuplicating(false);
        return;
      }
      if (!response.ok) throw new Error(body?.error ?? FAILED);
      onDuplicated(body.formSlug);
    } catch (err) {
      setError(err instanceof Error ? err.message : FAILED);
      setDuplicating(false);
    }
  };

  return {
    duplicating,
    error,
    confirmingReplace,
    duplicate: () => post(false),
    replace: () => post(true),
    cancelReplace: () => setConfirmingReplace(false),
  };
}
