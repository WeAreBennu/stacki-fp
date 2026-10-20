// Submissions API - Single submission operations
// Part of Issue #15 - Implement Admin Submission Management
//
// ITAR controlled submissions are only visible to verified US persons: for
// anyone else they do not exist (404). Confidential values are decrypted
// for the response, re-encrypted on edit, and every read is logged.

import type { APIRoute } from 'astro';
import { getSubmission, updateSubmission, SubmissionConflictError } from '@/lib/submissions/submissionService';
import { submissionIdSchema, updateSubmissionSchema } from '@/lib/submissions/validation';
import { getFormSchema } from '@/lib/forms/formService';
import { requireRole } from '@/lib/auth/requireRole';
import { canViewSubmission } from '@/lib/confidential/access';
import { encryptFormData } from '@/lib/confidential/protectFormData';
import { presentSubmission } from '@/lib/confidential/presentSubmission';
import { toggleLabelsOf } from '@/lib/forms/groupToggles';
import type { Submission } from '@/lib/submissions/types';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

async function protect(current: Submission, formData: Record<string, any>) {
  const schema = current.form_schema_id ? await getFormSchema(current.form_schema_id) : null;
  return schema ? encryptFormData(formData, schema) : formData;
}

// The admin view shows group toggles by label. Labels are a display aid: a
// schema that is gone or cannot be loaded leaves the toggle ids showing.
async function labelSchema(formSchemaId: string | null) {
  if (!formSchemaId) return null;
  try {
    return await getFormSchema(formSchemaId);
  } catch {
    return null;
  }
}

async function present(submission: Submission, viewerId: string) {
  const schema = await labelSchema(submission.form_schema_id);
  const presented = await presentSubmission(submission, viewerId);
  return { ...presented, toggle_labels: schema ? toggleLabelsOf(schema) : {} };
}

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const validatedParams = submissionIdSchema.parse({ id: params.id });
    const submission = await getSubmission(validatedParams.id);

    if (!submission || !canViewSubmission(authResult, submission)) return notFound();

    return json(await present(submission, authResult.id));
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission ID', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const validatedParams = submissionIdSchema.parse({ id: params.id });
    const body = await request.json();
    const { edit_reason, expected_version, ...updateFields } = updateSubmissionSchema.parse(body);

    const current = await getSubmission(validatedParams.id);
    if (!current || !canViewSubmission(authResult, current)) return notFound();

    const fields = updateFields.form_data
      ? { ...updateFields, form_data: await protect(current, updateFields.form_data) }
      : updateFields;

    const submission = await updateSubmission(validatedParams.id, fields, {
      editedBy: authResult.id,
      editReason: edit_reason,
      expectedVersion: expected_version,
    });

    return json(await present(submission, authResult.id));
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Validation failed', details: error.issues }, 400);
    }
    if (error instanceof SubmissionConflictError) {
      const latest = await present(error.currentSubmission, authResult.id);
      return json({ error: error.message, current: latest }, 409);
    }
    if (error instanceof Error && error.message === 'Submission not found') {
      return notFound();
    }
    return safeApiErrorResponse(error);
  }
};
