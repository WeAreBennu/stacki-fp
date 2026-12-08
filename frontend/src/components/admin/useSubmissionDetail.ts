// The dialog shows the list row as it is. When it records group toggles,
// their labels are loaded from the detail API in the background (until
// then, or if that fails, the toggle ids show).

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const hasGroupToggles = (formData: SubmissionWithUser['form_data'] | null) =>
  Object.values(formData ?? {}).some(
    (step) => !!step && typeof step === 'object' && Object.keys(step).some((key) => key.endsWith(TOGGLES_SUFFIX))
  );

// Flow submissions (pinned to module revisions) get their sections from the detail API too.
const needsDetail = (submission: SubmissionWithUser) =>
  hasGroupToggles(submission.form_data) || !!submission.module_revisions;

const load = (id: string) =>
  authFetch(`/api/submissions/${id}`).then(async (response) => {
    if (!response.ok) throw new Error('Failed to load submission');
    return (await response.json()) as SubmissionWithUser;
  });

export function useSubmissionDetail(submission: SubmissionWithUser) {
  const [detail, setDetail] = useState<SubmissionWithUser>(submission);

  useEffect(() => {
    let cancelled = false;
    setDetail(submission);
    if (needsDetail(submission)) {
      load(submission.id)
        .then(
          (body) =>
            !cancelled &&
            setDetail({
              ...submission,
              toggle_labels: body.toggle_labels,
              flow_sections: body.flow_sections,
              flow_edit_sections: body.flow_edit_sections,
              internal: body.internal,
            })
        )
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [submission]);

  return { detail };
}
