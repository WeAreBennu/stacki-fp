// User deactivation API endpoint
// Part of Milestone 2: Admin & Permissions

import type { APIRoute } from 'astro';
import { deactivateUser } from '@/lib/users/userService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const POST: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = params;
    if (!id) {
      return new Response(JSON.stringify({ error: 'User ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Staff cannot deactivate their own account, which could lock everyone out.
    if (id === authResult.id) {
      return new Response(JSON.stringify({ error: "You can't deactivate your own account" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const user = await deactivateUser(id);

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error, 400);
  }
};
