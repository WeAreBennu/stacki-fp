// Form schema API - Create new form
// Developer-only endpoint

import type { APIRoute } from 'astro';
import { createFormSchema } from '@/lib/forms/formService';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { name, description, version, steps, created_by } = body;

    if (!name || !steps) {
      return new Response(
        JSON.stringify({ error: 'Name and steps are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const schema = await createFormSchema({
      name,
      description,
      version: version || 1,
      steps,
      created_by: created_by || 'system', // TODO: Get from auth
    });

    return new Response(JSON.stringify(schema), {
      status: 201,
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
