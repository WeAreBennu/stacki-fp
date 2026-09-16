// Form submission API
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { submitForm } from '@/lib/forms/formService';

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

    const submissionId = await submitForm({
      form_id: formId,
      user_id: userId,
      data,
    });

    return new Response(JSON.stringify({ id: submissionId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
