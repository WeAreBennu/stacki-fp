// Duplicate a past build sheet (Phase II SOW 3b): the response for a client
// copying one of their own submissions into a new build sheet draft. The I/O
// lives here; what goes into the draft is decided by buildDuplicateDraft.
// A draft in progress is never overwritten unless the client said so.
import type { AuthorizedUser } from '@/lib/auth/requireRole';
import { createServerClient } from '@/lib/db/supabase';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import type { CustomerSubmission } from '@/lib/submissions/types';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { companyRefusal } from '@/lib/flows/companyGuard';
import { getFlowDraft, replaceFlowDraft } from '@/lib/flows/flowDrafts';
import { flowFailure } from '@/lib/flows/flowFailure';
import { jsonResponse } from '@/lib/flows/flowResponses';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { auditDuplicate } from '@/lib/flows/duplicate/auditDuplicate';
import { buildDuplicateDraft } from '@/lib/flows/duplicate/buildDuplicateDraft';

export interface DuplicateRequest {
  reference: string;
  // True once the client confirmed their draft in progress may be replaced.
  replaceDraft: boolean;
}

export const DRAFT_EXISTS_MESSAGE =
  'You already have a build sheet draft in progress. Duplicating this submission replaces it.';

const notBuildSheet = () => jsonResponse({ error: 'Only a build sheet submission can be duplicated' }, 422);

function isSubmissionOf(submission: CustomerSubmission, formId: string): boolean {
  return (submission.form_schema_id ?? submission.form_id) === formId;
}

export async function duplicateFlowResponse(user: AuthorizedUser, request: DuplicateRequest): Promise<Response> {
  try {
    const refusal = await companyRefusal(createServerClient(), user);
    if (refusal) return refusal;

    const submission = await getMySubmissionByReference(request.reference, user.id);
    if (!submission) return jsonResponse({ error: 'Submission not found' }, 404);

    const form = await getFlowForm();
    if (!form || !isSubmissionOf(submission, form.id)) return notBuildSheet();

    if (!request.replaceDraft && (await getFlowDraft(form.id, user.id))) {
      return jsonResponse({ error: DRAFT_EXISTS_MESSAGE, code: 'draft_exists' }, 409);
    }

    const pins = await latestModuleRevisions(moduleSlugsOf(BUILD_SHEET_FLOW));
    const draft = buildDuplicateDraft(BUILD_SHEET_FLOW, await loadPinnedModules(pins), {
      answers: submission.form_data,
      flowVersion: submission.flow_version ?? null,
    });
    if (!draft) return notBuildSheet();

    await replaceFlowDraft({
      formId: form.id,
      userId: user.id,
      data: draft.answers,
      position: draft.position,
      pins,
      flowVersion: BUILD_SHEET_FLOW.version,
    });
    await auditDuplicate({ userId: user.id, submissionId: submission.id, reference: submission.reference });
    return jsonResponse({ formSlug: form.slug }, 201);
  } catch (error) {
    return flowFailure(error);
  }
}
