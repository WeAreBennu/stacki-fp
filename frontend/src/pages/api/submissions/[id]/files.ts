// Download a file from a confidential file field of a submission,
// decrypted. Same visibility as the submission itself (verified US persons
// for ITAR controlled ones), and every download is logged.
// Query: ?field=<step id>.<field id>&index=<n> (n for multi-file fields).

import type { APIRoute } from 'astro';
import { getSubmission } from '@/lib/submissions/submissionService';
import { submissionIdSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { canViewSubmission } from '@/lib/confidential/access';
import { decryptFormData } from '@/lib/confidential/protectFormData';
import { confidentialFolder, readConfidentialFile } from '@/lib/confidential/confidentialFiles';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { UploadedFileRef } from '@/lib/forms/types';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const notFound = () =>
  new Response(JSON.stringify({ error: 'File not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ params, url, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const parsed = submissionIdSchema.safeParse({ id: params.id });
    const [stepId, fieldId] = (url.searchParams.get('field') ?? '').split('.');
    const index = Number(url.searchParams.get('index') ?? '0');
    if (!parsed.success || !stepId || !fieldId || !Number.isInteger(index) || index < 0) return notFound();

    const submission = await getSubmission(parsed.data.id);
    if (!submission || !canViewSubmission(authResult, submission)) return notFound();

    const formId = submission.form_schema_id ?? '';
    const { data } = await decryptFormData(submission.form_data, formId);
    const value = data[stepId]?.[fieldId];
    const ref = (Array.isArray(value) ? value[index] : index === 0 ? value : undefined) as UploadedFileRef | undefined;
    // Only files this submitter uploaded to this form field are served.
    if (!ref?.encrypted || !ref.path?.startsWith(confidentialFolder(submission.user_id, formId, fieldId))) return notFound();

    const bytes = await readConfidentialFile(ref, formId, fieldId);
    await createAuditLogEntry({
      user_id: authResult.id,
      action: 'VIEW',
      resource_type: 'submission',
      resource_id: submission.id,
      new_data: { file: `${stepId}.${fieldId}`, index },
      itar_controlled: submission.itar_controlled,
    });

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': ref.type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${ref.name.replace(/[^\w.\- ]/g, '_')}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
