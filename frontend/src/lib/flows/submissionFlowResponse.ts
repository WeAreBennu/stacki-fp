// Load response for editing an existing submitted build sheet: returns the
// exact pinned module revisions the submission was filed against (stripped of
// switched-off and internal QP-only fields) plus its migrated answers.
import { flowFailure } from '@/lib/flows/flowFailure';
import { jsonResponse } from '@/lib/flows/flowResponses';
import { getFlowForm, loadPinnedModules } from '@/lib/flows/flowService';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { staffEditModules } from '@/lib/submissions/staffFlowEdit';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export async function loadSubmissionFlowResponse(submission: SubmissionWithUser): Promise<Response> {
  if (!submission.module_revisions) {
    return jsonResponse({ error: 'This submission cannot be edited as a build sheet flow' }, 404);
  }

  try {
    const [rawModules, form] = await Promise.all([
      loadPinnedModules(submission.module_revisions),
      getFlowForm(),
    ]);
    const modules = staffEditModules(rawModules);
    const answers = migrateFlowAnswers(submission.form_data, submission.flow_version ?? 1);

    return jsonResponse(
      {
        formId: submission.form_id ?? submission.form_schema_id ?? form?.id ?? 'build-sheet',
        name: form?.name ?? 'Build sheet',
        modules,
        pins: submission.module_revisions,
        answers,
        position: null,
      },
      200,
    );
  } catch (error) {
    return flowFailure(error);
  }
}
