// The list only carries redacted form data. For an ITAR controlled
// submission the dialog loads the full record, which the server decrypts,
// marks and logs as a view.

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export function useSubmissionDetail(submission: SubmissionWithUser) {
  const [detail, setDetail] = useState<SubmissionWithUser | null>(submission.itar_controlled ? null : submission);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!submission.itar_controlled) {
      setDetail(submission);
      return;
    }

    let cancelled = false;
    setDetail(null);
    authFetch(`/api/submissions/${submission.id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Failed to load submission');
        return response.json();
      })
      .then((body: SubmissionWithUser) => !cancelled && setDetail(body))
      .catch((err: Error) => !cancelled && setError(err.message));

    return () => {
      cancelled = true;
    };
  }, [submission]);

  return { detail, error };
}
