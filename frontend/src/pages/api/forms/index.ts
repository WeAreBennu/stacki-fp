// Form schema API - List all schemas
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { listFormSchemas } from '@/lib/forms/formService';
import { requireRole } from '@/lib/auth/requireRole';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const schemas = await listFormSchemas();

    return new Response(JSON.stringify({ schemas }), {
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
