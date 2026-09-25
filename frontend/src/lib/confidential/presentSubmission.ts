// Turns stored submissions (confidential values encrypted) into what an
// allowed viewer sees. Callers check canViewSubmission() first. Opening a
// controlled submission is logged as a VIEW and carries the ITAR marking.

import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { Submission, SubmissionVersion } from '@/lib/submissions/types';
import { getItarMarking } from './marking';
import { decryptFormData, redactEncrypted } from './protectFormData';

export interface PresentedSubmission {
  confidential_fields: string[];
  itar_marking?: string;
}

export async function presentSubmission<T extends Submission>(
  submission: T,
  viewerId: string
): Promise<T & PresentedSubmission> {
  const { data, confidentialKeys } = await decryptFormData(submission.form_data, submission.form_schema_id ?? '');
  const out: T & PresentedSubmission = { ...submission, form_data: data, confidential_fields: confidentialKeys };
  if (!submission.itar_controlled) return out;

  await createAuditLogEntry({
    user_id: viewerId,
    action: 'VIEW',
    resource_type: 'submission',
    resource_id: submission.id,
    itar_controlled: true,
  });
  return { ...out, itar_marking: await getItarMarking() };
}

// List views never show confidential values; the detail view does.
export function redactSubmission<T extends Submission>(submission: T): T {
  return { ...submission, form_data: redactEncrypted(submission.form_data) };
}

export async function presentVersion(version: SubmissionVersion, formId: string): Promise<SubmissionVersion> {
  return {
    ...version,
    old_data: (await decryptFormData(version.old_data, formId)).data,
    new_data: (await decryptFormData(version.new_data, formId)).data,
  };
}
