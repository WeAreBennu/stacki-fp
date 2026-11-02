// Returns the authenticated caller's own identity.
// No DB call needed: middleware already resolved and verified locals.user.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  if (locals.accountInactive) {
    return new Response(JSON.stringify({ error: 'Account is deactivated', code: 'account_deactivated' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  return new Response(JSON.stringify(authResult), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
