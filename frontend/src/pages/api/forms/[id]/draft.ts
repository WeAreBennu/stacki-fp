// Form draft API - Save and retrieve drafts
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getDraft, getFormSchema, saveDraft } from '@/lib/forms/formService';
import { validateDraftData } from '@/lib/forms/submissionValidation';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { decryptFormData, encryptFormData } from '@/lib/confidential/protectFormData';
import type { FormDraft } from '@/lib/forms/types';

// A draft belongs to one user (form_id + user_id), so its owner always sees
// their own confidential values.
async function readable(draft: FormDraft | null, formId: string) {
  if (!draft) return draft;
  return { ...draft, data: (await decryptFormData(draft.data, formId)).data };
}

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { id: formId } = params;
    const userId = authResult.id;

    if (!formId) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const accessCheck = await ensureFormAccess(formId, authResult);
    if (accessCheck) return accessCheck;

    const draft = await readable(await getDraft(formId, userId), formId);

    return new Response(JSON.stringify({ draft }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { id: formId } = params;
    const userId = authResult.id;

    if (!formId) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const { current_step, completed_steps, data } = body;

    const schema = await getFormSchema(formId);
    if (!schema) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const accessCheck = await ensureFormAccess(formId, authResult);
    if (accessCheck) return accessCheck;

    const validation = validateDraftData(schema, data || {});
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: validation.errors }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const draft = await saveDraft({
      form_id: formId,
      user_id: userId,
      current_step,
      completed_steps: completed_steps || [],
      data: await encryptFormData(data || {}, schema),
    });

    return new Response(JSON.stringify({ draft: await readable(draft, formId) }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
