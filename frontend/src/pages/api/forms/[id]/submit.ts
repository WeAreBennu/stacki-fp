// Form submission API
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getFormSchema, submitForm } from '@/lib/forms/formService';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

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
    const { data } = body;

    if (!data) {
      return new Response(JSON.stringify({ error: 'Form data required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const schema = await getFormSchema(formId);
    if (!schema) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const validation = validateSubmission(schema, data);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: validation.errors }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const submissionId = await submitForm({
      form_id: formId,
      user_id: userId,
      data: validation.data,
    });

    return new Response(JSON.stringify({ id: submissionId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
