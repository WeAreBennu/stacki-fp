// Form draft API - Save and retrieve drafts
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getDraft, getFormSchema, saveDraft } from '@/lib/forms/formService';
import { validateDraftData } from '@/lib/forms/submissionValidation';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  try {
    const { id: formId } = params;
    const userId = locals.user?.id;

    if (!userId) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!formId) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const draft = await getDraft(formId, userId);

    return new Response(JSON.stringify({ draft }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ params, request, locals }) => {
  try {
    const { id: formId } = params;
    const userId = locals.user?.id;

    if (!userId) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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
      data,
    });

    return new Response(JSON.stringify({ draft }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
