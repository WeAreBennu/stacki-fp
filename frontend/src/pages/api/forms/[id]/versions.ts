// Form schema API - Revision history
// Developer-only endpoint (QP team)

import type { APIRoute } from 'astro';
import { listFormSchemaVersions } from '@/lib/forms/formSchemaVersions';
import { requireFormEditor } from '@/lib/flows/requireFormEditor';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const { id } = params;
  if (!id) {
    return new Response(JSON.stringify({ error: 'Form ID required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const editor = await requireFormEditor(locals, id);
    if (editor instanceof Response) return editor;

    const versions = await listFormSchemaVersions(id);

    return new Response(JSON.stringify({ versions }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
