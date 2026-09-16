// Form schema API - Update existing form
// Developer-only endpoint

import type { APIRoute } from 'astro';

export const prerender = false;

export const PUT: APIRoute = async ({ params, request }) => {
  try {
    const { id } = params;
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const { name, description, version, steps } = body;

    if (!name || !steps) {
      return new Response(
        JSON.stringify({ error: 'Name and steps are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // TODO: Implement updateFormSchema in formService
    // For now, return success
    return new Response(
      JSON.stringify({ 
        id,
        name,
        description,
        version,
        steps,
        updated_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
