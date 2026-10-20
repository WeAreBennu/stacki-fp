// The list only carries redacted form data. For an ITAR controlled
// submission the dialog loads the full record, which the server decrypts,
// marks and logs as a view. An uncontrolled row is shown as it is; when it
// records group toggles, their labels are loaded from the detail API in the
// background (until then, or if that fails, the toggle ids show).

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const hasGroupToggles = (formData: SubmissionWithUser['form_data'] | null) =>
  Object.values(formData ?? {}).some(
    (step) => !!step && typeof step === 'object' && Object.keys(step).some((key) => key.endsWith(TOGGLES_SUFFIX))
  );

const load = (id: string) =>
  authFetch(`/api/submissions/${id}`).then(async (response) => {
    if (!response.ok) throw new Error('Failed to load submission');
    return (await response.json()) as SubmissionWithUser;
  });

export function useSubmissionDetail(submission: SubmissionWithUser) {
  const [detail, setDetail] = useState<SubmissionWithUser | null>(submission.itar_controlled ? null : submission);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!submission.itar_controlled) {
      setDetail(submission);
      if (hasGroupToggles(submission.form_data)) {
        load(submission.id)
          .then((body) => !cancelled && setDetail({ ...submission, toggle_labels: body.toggle_labels }))
          .catch(() => undefined);
      }
      return () => {
        cancelled = true;
      };
    }

    setDetail(null);
    load(submission.id)
      .then((body) => !cancelled && setDetail(body))
      .catch((err: Error) => !cancelled && setError(err.message));

    return () => {
      cancelled = true;
    };
  }, [submission]);

  return { detail, error };
}
